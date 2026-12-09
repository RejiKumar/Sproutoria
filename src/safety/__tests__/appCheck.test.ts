import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';

import {
  createAppCheckProvider,
  getAppCheckProvider,
  NoopAppCheck,
  setAppCheckProviderForTesting,
  type AppCheckProvider,
} from '@/safety/appCheck';

class FakeProvider implements AppCheckProvider {
  available = true;

  async getToken(): Promise<'unavailable'> {
    return 'unavailable';
  }
}

describe('app check provider', () => {
  const originalEnv = process.env.EXPO_PUBLIC_APP_CHECK_ENABLED;

  beforeEach(() => {
    delete process.env.EXPO_PUBLIC_APP_CHECK_ENABLED;
    setAppCheckProviderForTesting(null);
  });

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.EXPO_PUBLIC_APP_CHECK_ENABLED;
    } else {
      process.env.EXPO_PUBLIC_APP_CHECK_ENABLED = originalEnv;
    }
    setAppCheckProviderForTesting(null);
  });

  it('returns an inert provider by default', async () => {
    const provider = getAppCheckProvider();
    expect(provider).toBeInstanceOf(NoopAppCheck);
    expect(provider.available).toBe(false);
    await expect(provider.getToken()).resolves.toBe('unavailable');
  });

  it('createAppCheckProvider stays inert even with the flag on (native SDK deferred)', () => {
    process.env.EXPO_PUBLIC_APP_CHECK_ENABLED = 'true';
    expect(createAppCheckProvider().available).toBe(false);
  });

  it('honors the testing seam and resets to default', () => {
    setAppCheckProviderForTesting(new FakeProvider());
    expect(getAppCheckProvider().available).toBe(true);
    setAppCheckProviderForTesting(null);
    expect(getAppCheckProvider().available).toBe(false);
  });
});
