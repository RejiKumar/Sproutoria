import type { RewardProvider, RewardUnlockRequest, RewardUnlockResult } from '@/rewards/provider';

/**
 * Development/test reward provider. It simulates a rewarded view with a short delay and grants the
 * unlock. It is deliberately obvious in the UI that this is a test reward and NOT a real
 * advertisement, and it must never be the provider in a production build (see
 * `createRewardProvider` in `@/rewards/index`, which disables rewards in prod unconditionally).
 */
export class MockRewardedAdProvider implements RewardProvider {
  readonly id = 'mock-rewarded-ad';
  readonly available = true;
  readonly label = 'Watch a test reward (dev only)';

  private readonly delayMs: number;

  constructor(delayMs = 0) {
    this.delayMs = delayMs;
  }

  async requestUnlock(request: RewardUnlockRequest): Promise<RewardUnlockResult> {
    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }
    return { ok: true, levelId: request.levelId };
  }
}
