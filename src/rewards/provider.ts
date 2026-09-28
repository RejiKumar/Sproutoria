/**
 * Rewarded-unlock seam, modelled on `src/billing/provider.ts`.
 *
 * The seam grants a level unlock in exchange for a rewarded view. It never takes payment: purchases
 * stay parent-only in `src/billing`, and a child cannot buy anything through this interface. The
 * only implementation shipped here is an explicitly development/test provider; production always
 * resolves to the disabled provider, so the app can never record an unlock that implies a real
 * advertisement was watched. A real ad SDK is added behind this seam in a later, credentials-gated
 * release.
 */

export interface RewardUnlockRequest {
  /** The specific level being unlocked. One rewarded view opens this level only. */
  levelId: string;
  gameId: string;
  levelOrder: number;
}

export type RewardUnlockResult =
  | { ok: true; levelId: string }
  | {
      ok: false;
      code: 'unavailable' | 'declined' | 'failed';
      message: string;
    };

export interface RewardProvider {
  readonly id: string;
  readonly available: boolean;
  /** Child-facing label for the unlock action. Must never claim a real advertisement. */
  readonly label: string;
  requestUnlock(request: RewardUnlockRequest): Promise<RewardUnlockResult>;
}

export const REWARD_UNLOCK_UNAVAILABLE_MESSAGE =
  'Rewards are not available in this build yet. Ask a grown-up to keep playing the free levels.';

export class DisabledRewardProvider implements RewardProvider {
  readonly id = 'disabled';
  readonly available = false;
  readonly label = 'Not available';

  async requestUnlock(_request: RewardUnlockRequest): Promise<RewardUnlockResult> {
    return {
      ok: false,
      code: 'unavailable',
      message: REWARD_UNLOCK_UNAVAILABLE_MESSAGE,
    };
  }
}
