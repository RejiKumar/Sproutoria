import type { ContentPack, LevelDefinition, RewardDefinition } from '@/data/model/content';

export function resolveRewards(level: LevelDefinition, pack: ContentPack): RewardDefinition[] {
  const rewardIds = level.rewardIds ?? [];
  if (rewardIds.length === 0) {
    return [];
  }
  const byId = new Map(pack.rewards.map((reward) => [reward.id, reward]));
  return rewardIds
    .map((id) => byId.get(id))
    .filter((reward): reward is RewardDefinition => reward !== undefined);
}
