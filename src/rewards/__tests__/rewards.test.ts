import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { env } from '@/config/env';
import {
  createRewardProvider,
  DisabledRewardProvider,
  MockRewardedAdProvider,
  REWARD_UNLOCK_UNAVAILABLE_MESSAGE,
  type RewardUnlockRequest,
} from '@/rewards';

const request: RewardUnlockRequest = {
  levelId: 'level-count-11',
  gameId: 'game-count',
  levelOrder: 11,
};

describe('DisabledRewardProvider', () => {
  it('never grants an unlock', async () => {
    const result = await new DisabledRewardProvider().requestUnlock(request);
    expect(result).toEqual({
      ok: false,
      code: 'unavailable',
      message: REWARD_UNLOCK_UNAVAILABLE_MESSAGE,
    });
  });

  it('reports itself as unavailable and never implies an advertisement', () => {
    const provider = new DisabledRewardProvider();
    expect(provider.available).toBe(false);
    expect(provider.label.toLowerCase()).not.toMatch(/watch|advert/);
  });
});

describe('MockRewardedAdProvider', () => {
  it('grants only the requested level', async () => {
    const result = await new MockRewardedAdProvider().requestUnlock(request);
    expect(result).toEqual({ ok: true, levelId: 'level-count-11' });
  });

  it('is explicit that it is a development-only test reward', () => {
    const provider = new MockRewardedAdProvider();
    expect(provider.label.toLowerCase()).toContain('dev only');
    expect(provider.id).toBe('mock-rewarded-ad');
  });

  it('can simulate an async rewarded view', async () => {
    const result = await new MockRewardedAdProvider(5).requestUnlock(request);
    expect(result.ok).toBe(true);
  });
});

describe('createRewardProvider', () => {
  const originalFlag = process.env.EXPO_PUBLIC_REWARDED_ADS_ENABLED;
  const originalAppEnv = process.env.EXPO_PUBLIC_APP_ENV;

  afterEach(() => {
    if (originalFlag === undefined) {
      delete process.env.EXPO_PUBLIC_REWARDED_ADS_ENABLED;
    } else {
      process.env.EXPO_PUBLIC_REWARDED_ADS_ENABLED = originalFlag;
    }
    if (originalAppEnv === undefined) {
      delete process.env.EXPO_PUBLIC_APP_ENV;
    } else {
      process.env.EXPO_PUBLIC_APP_ENV = originalAppEnv;
    }
  });

  /**
   * `env` resolves the app environment at import time, so each combination has to be evaluated in a
   * fresh module registry. The provider is compared by `id` rather than by constructor, because a
   * re-import produces new class identities.
   */
  function providerFor(
    appEnv: 'qa' | 'prod',
    flag: string | undefined,
  ): {
    id: string;
    available: boolean;
  } {
    process.env.EXPO_PUBLIC_APP_ENV = appEnv;
    if (flag === undefined) {
      delete process.env.EXPO_PUBLIC_REWARDED_ADS_ENABLED;
    } else {
      process.env.EXPO_PUBLIC_REWARDED_ADS_ENABLED = flag;
    }
    let resolved: { id: string; available: boolean } = { id: '', available: false };
    jest.isolateModules(() => {
      // A fresh module registry is the only way to re-evaluate the import-time env lookup, and it
      // requires a CommonJS require; the static import at the top of this file would be cached.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('@/rewards') as typeof import('@/rewards');
      const provider = mod.createRewardProvider();
      resolved = { id: provider.id, available: provider.available };
    });
    return resolved;
  }

  it('is disabled in production even when the opt-in flag is true', () => {
    expect(providerFor('prod', 'true')).toEqual({ id: 'disabled', available: false });
  });

  it('is disabled in production for any other flag value', () => {
    expect(providerFor('prod', 'false')).toEqual({ id: 'disabled', available: false });
  });

  it('is disabled in QA when the opt-in flag is absent', () => {
    expect(providerFor('qa', undefined)).toEqual({ id: 'disabled', available: false });
  });

  it('is disabled in QA unless the flag is exactly "true"', () => {
    for (const flag of ['false', '1', 'TRUE', 'yes', '']) {
      expect(providerFor('qa', flag)).toEqual({ id: 'disabled', available: false });
    }
  });

  it('uses the development mock in QA only with the explicit opt-in', () => {
    expect(providerFor('qa', 'true')).toEqual({
      id: 'mock-rewarded-ad',
      available: true,
    });
  });

  it('matches the statically imported provider in the current build', () => {
    // Guards the cases above against silently testing a different code path than the app uses.
    expect(createRewardProvider().id).toBe(
      env.isProd
        ? 'disabled'
        : process.env.EXPO_PUBLIC_REWARDED_ADS_ENABLED === 'true'
          ? 'mock-rewarded-ad'
          : 'disabled',
    );
  });
});
