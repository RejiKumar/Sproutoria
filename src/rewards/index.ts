import { env } from '@/config/env';
import { MockRewardedAdProvider } from '@/rewards/mockRewardedAd';
import { DisabledRewardProvider, type RewardProvider } from '@/rewards/provider';

export {
  DisabledRewardProvider,
  REWARD_UNLOCK_UNAVAILABLE_MESSAGE,
  type RewardProvider,
  type RewardUnlockRequest,
  type RewardUnlockResult,
} from '@/rewards/provider';
export { MockRewardedAdProvider } from '@/rewards/mockRewardedAd';

/**
 * Resolves the reward provider for the current build.
 *
 * Production is disabled unconditionally, so a mistaken flag can never let a production build grant
 * an unlock that implies a real advertisement was watched. QA additionally requires the opt-in flag
 * before the development/test provider is used, so the default build has no reward path at all.
 */
export function createRewardProvider(): RewardProvider {
  if (env.isProd) {
    return new DisabledRewardProvider();
  }
  if (process.env.EXPO_PUBLIC_REWARDED_ADS_ENABLED === 'true') {
    return new MockRewardedAdProvider();
  }
  return new DisabledRewardProvider();
}
