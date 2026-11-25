import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { playCue } from '@/audio';
import { dailyGoalFor } from '@/controls/store';
import {
  applyPlay,
  emptyStreak,
  normaliseStreak,
  type PlayOutcome,
  type StreakState,
} from '@/streak/rules';

export const STREAK_STORAGE_KEY = 'wondersprout/streak/v1';

export interface StreakStore {
  byChild: Record<string, StreakState>;
  recordPlay: (childId: string | null, now?: Date) => PlayOutcome | null;
}

export const useStreakStore = create<StreakStore>()(
  persist(
    (set, get) => ({
      byChild: {},
      recordPlay: (childId, now = new Date()) => {
        if (!childId) {
          return null;
        }
        const outcome = applyPlay(
          get().byChild[childId] ?? emptyStreak(),
          now,
          dailyGoalFor(childId),
        );
        set((state) => ({ byChild: { ...state.byChild, [childId]: outcome.state } }));
        if (outcome.goalJustReached || outcome.milestone !== null) {
          playCue('reward');
        }
        return outcome;
      },
    }),
    {
      name: STREAK_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ byChild: state.byChild }),
      merge: (persisted, current) => {
        const raw = (persisted as { byChild?: Record<string, unknown> } | undefined)?.byChild;
        const byChild: Record<string, StreakState> = {};
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          for (const [id, value] of Object.entries(raw)) {
            byChild[id] = normaliseStreak(value);
          }
        }
        return { ...current, byChild };
      },
    },
  ),
);

export function selectStreak(state: StreakStore, childId: string | null): StreakState {
  return (childId && state.byChild[childId]) || emptyStreak();
}
