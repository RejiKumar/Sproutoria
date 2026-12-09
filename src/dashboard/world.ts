import type { ContentPack } from '@/data/model/content';
import type { ProgressionState } from '@/progression/types';
import { buildWorldState } from '@/world';

export interface WorldProgress {
  worldId: string;
  worldName: string;
  placedCount: number;
  totalCount: number;
}

export interface WorldSummary {
  worlds: WorldProgress[];
  collectedRewards: number;
  totalRewards: number;
}

export function worldProgressFor(pack: ContentPack, progress: ProgressionState): WorldSummary {
  return {
    worlds: pack.worlds.map((world) => {
      const state = buildWorldState(pack, world.id, progress.collectedRewardIds);
      return {
        worldId: world.id,
        worldName: world.name,
        placedCount: state.placedCount,
        totalCount: state.totalCount,
      };
    }),
    collectedRewards: pack.rewards.filter((reward) =>
      progress.collectedRewardIds.includes(reward.id),
    ).length,
    totalRewards: pack.rewards.length,
  };
}
