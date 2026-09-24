import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ContentPack } from '@/data/model/content';
import type { SessionResult } from '@/game/types';
import { applySessionOutcome, emptyProgression, outcomeFromResult } from '@/progression';
import type { ProgressionState, SessionOutcome } from '@/progression/types';

const STORAGE_KEY = 'wondersprout/progression/v1';

function ensureHydratedProgress(state: ProgressionState): ProgressionState {
  if (state && typeof state === 'object' && state.version === 1) {
    return {
      ...emptyProgression(),
      ...state,
      games: state.games ?? {},
      collectedRewardIds: state.collectedRewardIds ?? [],
      achievedKeys: state.achievedKeys ?? [],
      skills: state.skills ?? {},
      totalXp: state.totalXp ?? 0,
      totalStars: state.totalStars ?? 0,
    };
  }
  return emptyProgression();
}

export interface ProgressionStore {
  isHydrated: boolean;
  progress: ProgressionState;
  recordOutcome: (outcome: SessionOutcome, pack: ContentPack) => void;
  recordResult: (result: SessionResult, pack: ContentPack, completedAt?: number) => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useProgressionStore = create<ProgressionStore>()(
  persist(
    (set, get) => ({
      isHydrated: false,
      progress: emptyProgression(),
      recordOutcome: (outcome, pack) => {
        set({ progress: applySessionOutcome(get().progress, outcome, pack) });
      },
      recordResult: (result, pack, completedAt) => {
        const outcome = outcomeFromResult(result, completedAt);
        set({ progress: applySessionOutcome(get().progress, outcome, pack) });
      },
      setHydrated: (hydrated) => set({ isHydrated: hydrated }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ progress: state.progress }),
      merge: (persisted, current) => {
        const candidate = (persisted as { progress?: ProgressionState } | undefined)?.progress;
        return {
          ...current,
          progress: ensureHydratedProgress(candidate ?? emptyProgression()),
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);

export function hasCollectedReward(progress: ProgressionState, rewardId: string): boolean {
  return progress.collectedRewardIds.includes(rewardId);
}
