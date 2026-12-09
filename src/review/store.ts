import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  applyAttempts,
  normaliseReviewState,
  type AttemptLike,
  type ReviewState,
} from '@/review/rules';

export const REVIEW_STORAGE_KEY = 'wondersprout/review/v1';

export interface ReviewStore {
  byChild: Record<string, ReviewState>;
  recordAttempts: (childId: string | null, attempts: readonly AttemptLike[], now?: Date) => void;
}

const EMPTY: ReviewState = {};

export const useReviewStore = create<ReviewStore>()(
  persist(
    (set) => ({
      byChild: {},
      recordAttempts: (childId, attempts, now = new Date()) => {
        if (!childId || attempts.length === 0) {
          return;
        }
        set((state) => ({
          byChild: {
            ...state.byChild,
            [childId]: applyAttempts(state.byChild[childId] ?? EMPTY, attempts, now),
          },
        }));
      },
    }),
    {
      name: REVIEW_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ byChild: state.byChild }),
      merge: (persisted, current) => {
        const raw = (persisted as { byChild?: Record<string, unknown> } | undefined)?.byChild;
        const byChild: Record<string, ReviewState> = {};
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          for (const [id, value] of Object.entries(raw)) {
            byChild[id] = normaliseReviewState(value);
          }
        }
        return { ...current, byChild };
      },
    },
  ),
);

export function selectReviewState(state: ReviewStore, childId: string | null): ReviewState {
  return (childId && state.byChild[childId]) || EMPTY;
}
