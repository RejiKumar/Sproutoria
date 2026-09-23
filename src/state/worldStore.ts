import { create } from 'zustand';

import type { SessionResult } from '@/game/types';

export interface WorldStore {
  collectedRewardIds: string[];
  collectRewards: (rewardIds: string[]) => void;
  hasReward: (rewardId: string) => boolean;
}

export function collectResultRewards(
  result: SessionResult | undefined,
  collectRewards: (rewardIds: string[]) => void,
): void {
  if (result && result.rewarded.length > 0) {
    collectRewards(result.rewarded.map((reward) => reward.id));
  }
}

export const useWorldStore = create<WorldStore>((set, get) => ({
  collectedRewardIds: [],
  collectRewards: (rewardIds) => {
    if (rewardIds.length === 0) {
      return;
    }
    const known = new Set(get().collectedRewardIds);
    let changed = false;
    for (const rewardId of rewardIds) {
      if (!known.has(rewardId)) {
        known.add(rewardId);
        changed = true;
      }
    }
    if (changed) {
      set({ collectedRewardIds: Array.from(known) });
    }
  },
  hasReward: (rewardId) => get().collectedRewardIds.includes(rewardId),
}));
