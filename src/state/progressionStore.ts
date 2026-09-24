import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ContentPack } from '@/data/model/content';
import type { SessionResult } from '@/game/types';
import {
  applySessionOutcome,
  emptyProgression,
  MAX_SESSION_LOG,
  outcomeFromResult,
} from '@/progression';
import type { ProgressionState, SessionOutcome } from '@/progression/types';

export const STORAGE_KEY = 'wondersprout/progression/v1';

function ensureHydratedProgress(value: unknown): ProgressionState {
  if (value && typeof value === 'object' && (value as ProgressionState).version === 1) {
    const state = value as Partial<ProgressionState>;
    return {
      ...emptyProgression(),
      ...state,
      games: state.games ?? {},
      collectedRewardIds: state.collectedRewardIds ?? [],
      achievedKeys: state.achievedKeys ?? [],
      skills: state.skills ?? {},
      sessions: Array.isArray(state.sessions) ? state.sessions.slice(-MAX_SESSION_LOG) : [],
      totalXp: state.totalXp ?? 0,
      totalStars: state.totalStars ?? 0,
    };
  }
  return emptyProgression();
}

function ensureHydratedByChild(value: unknown): Record<string, ProgressionState> {
  if (!value || typeof value !== 'object') {
    return {};
  }
  const map = (value as { progressByChild?: unknown }).progressByChild;
  if (!map || typeof map !== 'object' || Array.isArray(map)) {
    return {};
  }
  const progressByChild: Record<string, ProgressionState> = {};
  for (const [childId, progress] of Object.entries(map)) {
    progressByChild[childId] = ensureHydratedProgress(progress);
  }
  return progressByChild;
}

export interface ProgressionStore {
  isHydrated: boolean;
  progressByChild: Record<string, ProgressionState>;
  recordOutcome: (outcome: SessionOutcome, pack: ContentPack, childId: string | null) => void;
  recordResult: (
    result: SessionResult,
    pack: ContentPack,
    childId: string | null,
    completedAt?: number,
  ) => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useProgressionStore = create<ProgressionStore>()(
  persist(
    (set, get) => ({
      isHydrated: false,
      progressByChild: {},
      recordOutcome: (outcome, pack, childId) => {
        if (!childId) {
          return;
        }
        set((state) => ({
          progressByChild: {
            ...state.progressByChild,
            [childId]: applySessionOutcome(
              state.progressByChild[childId] ?? emptyProgression(),
              outcome,
              pack,
            ),
          },
        }));
      },
      recordResult: (result, pack, childId, completedAt) => {
        if (!childId) {
          return;
        }
        const outcome = outcomeFromResult(result, completedAt);
        set((state) => ({
          progressByChild: {
            ...state.progressByChild,
            [childId]: applySessionOutcome(
              state.progressByChild[childId] ?? emptyProgression(),
              outcome,
              pack,
            ),
          },
        }));
      },
      setHydrated: (hydrated) => set({ isHydrated: hydrated }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ progressByChild: state.progressByChild }),
      merge: (persisted, current) => ({
        ...current,
        progressByChild: ensureHydratedByChild(persisted),
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);

export function selectChildProgress(
  state: ProgressionStore,
  childId: string | null,
): ProgressionState {
  return childId ? (state.progressByChild[childId] ?? emptyProgression()) : emptyProgression();
}

export function hasCollectedReward(
  state: ProgressionStore,
  childId: string | null,
  rewardId: string,
): boolean {
  return selectChildProgress(state, childId).collectedRewardIds.includes(rewardId);
}
