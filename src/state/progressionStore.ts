import { create } from 'zustand';

import { useAuthStore } from '@/auth/store';
import type { ContentPack } from '@/data/model/content';
import { persistProgressAfterOutcome } from '@/db/persistence';
import type { SessionResult } from '@/game/types';
import { applySessionOutcome, emptyProgression, outcomeFromResult } from '@/progression';
import {
  normaliseProgression,
  type ProgressionState,
  type SessionOutcome,
} from '@/progression/types';

/**
 * The in-memory progression cache. It is deliberately transient: every session
 * that lands here is also written to local SQLite + the sync outbox by
 * `persistProgressAfterOutcome`, and hydration at startup replays SQLite back
 * into this store. No AsyncStorage persistence.
 */
export interface ProgressionStore {
  isHydrated: boolean;
  progressByChild: Record<string, ProgressionState>;
  hydrate: (entries: Record<string, ProgressionState>) => void;
  recordOutcome: (outcome: SessionOutcome, pack: ContentPack, childId: string | null) => void;
  recordResult: (
    result: SessionResult,
    pack: ContentPack,
    childId: string | null,
    completedAt?: number,
  ) => void;
  setHydrated: (hydrated: boolean) => void;
}

function currentParentUid(): string | null {
  const auth = useAuthStore.getState();
  return auth.status === 'signedIn' ? auth.uid : null;
}

function gameNameFor(pack: ContentPack, gameId: string): string {
  return pack.games.find((game) => game.id === gameId)?.name ?? gameId;
}

export const useProgressionStore = create<ProgressionStore>()((set) => ({
  isHydrated: false,
  progressByChild: {},

  hydrate: (entries) =>
    set((state) => {
      const progressByChild = { ...state.progressByChild };
      for (const [childId, progress] of Object.entries(entries)) {
        // Rows persisted by an older build may lack the newer additive fields.
        progressByChild[childId] = normaliseProgression(progress);
      }
      return { progressByChild, isHydrated: true };
    }),

  recordOutcome: (outcome, pack, childId) => {
    if (!childId) {
      return;
    }
    const current = normaliseProgression(
      useProgressionStore.getState().progressByChild[childId] ?? emptyProgression(),
    );
    const next = applySessionOutcome(current, outcome, pack);
    if (next === current) {
      // Already awarded for this session id: no write, no persistence, no double count.
      return;
    }
    set((state) => ({
      progressByChild: { ...state.progressByChild, [childId]: next },
    }));
    void persistProgressAfterOutcome({
      parentUid: currentParentUid(),
      childId,
      nextState: next,
      outcome,
      gameName: gameNameFor(pack, outcome.gameId),
    }).catch(() => undefined);
  },

  recordResult: (result, pack, childId, completedAt = Date.now()) => {
    if (!childId) {
      return;
    }
    const outcome = outcomeFromResult(result, completedAt);
    const current = normaliseProgression(
      useProgressionStore.getState().progressByChild[childId] ?? emptyProgression(),
    );
    const next = applySessionOutcome(current, outcome, pack);
    if (next === current) {
      return;
    }
    set((state) => ({
      progressByChild: { ...state.progressByChild, [childId]: next },
    }));
    void persistProgressAfterOutcome({
      parentUid: currentParentUid(),
      childId,
      nextState: next,
      outcome,
      gameName: result.gameName,
    }).catch(() => undefined);
  },

  setHydrated: (hydrated) => set({ isHydrated: hydrated }),
}));

const EMPTY_CHILD_PROGRESSION: ProgressionState = emptyProgression();

export function selectChildProgress(
  state: ProgressionStore,
  childId: string | null,
): ProgressionState {
  if (!childId) {
    return EMPTY_CHILD_PROGRESSION;
  }
  return state.progressByChild[childId] ?? EMPTY_CHILD_PROGRESSION;
}

export function hasCollectedReward(
  state: ProgressionStore,
  childId: string | null,
  rewardId: string,
): boolean {
  return selectChildProgress(state, childId).collectedRewardIds.includes(rewardId);
}

/** Replaces the cache with local persistence state (startup hydration). */
export function hydrateProgressStore(entries: Record<string, ProgressionState>): void {
  const state = useProgressionStore.getState();
  state.hydrate(entries);
  state.setHydrated(true);
}
