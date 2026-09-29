import { create } from 'zustand';

import { useAuthStore } from '@/auth/store';
import { persistQuestRecord } from '@/quest/persistence';
import { confirmQuest, markQuestDone, proposeFamilyQuest } from '@/quest/rules';
import type { QuestRecord } from '@/quest/types';
import { useProgressionStore } from '@/state/progressionStore';

interface QuestStore {
  /** Per child: questId -> record. A quest the child never started has no record. */
  byChild: Record<string, Record<string, QuestRecord>>;
  isHydrated: boolean;
  hydrate: (byChild: Record<string, Record<string, QuestRecord>>) => void;
  /**
   * The child says they finished a quest. No reward is touched: the record becomes
   * `awaiting-confirmation`, which only a parent's confirmation can leave.
   */
  requestQuestDone: (questId: string, questScope: QuestRecord['scope'], childId: string) => void;
  /** A parent proposes a family quest. Lands in `proposed` until the child finishes it. */
  proposeFamily: (questId: string, childId: string) => void;
  /**
   * A parent confirms a pending quest. This is the single reward moment: only an
   * `awaiting-confirmation` record transitions to `completed`, and only then are the quest's rewards
   * granted through progression (idempotent on `completedQuestIds`) and persisted.
   */
  confirmRequest: (questId: string, childId: string, rewardIds: readonly string[]) => void;
}

function currentParentUid(): string {
  const auth = useAuthStore.getState();
  return auth.status === 'signedIn' ? (auth.uid ?? '') : '';
}

/**
 * Child-scoped quest store. The lifecycle is the store's one job: no reward is granted on the child's
 * tap, and a parent's confirmation is the sole path to `completed` + the reward grant. Hydration is
 * defensive upstream (`normaliseQuestRecord` discards malformed rows), and every transition persists
 * locally the same way creations do.
 */
export const useQuestStore = create<QuestStore>()((set, get) => {
  function patchRecord(childId: string, questId: string, next: QuestRecord): void {
    set((state) => {
      const books = { ...(state.byChild[childId] ?? {}) };
      books[questId] = next;
      return { byChild: { ...state.byChild, [childId]: books } };
    });
    void persistQuestRecord(currentParentUid(), next);
  }

  return {
    byChild: {},
    isHydrated: false,

    hydrate: (byChild) => set({ byChild, isHydrated: true }),

    requestQuestDone: (questId, questScope, childId) => {
      const books = get().byChild[childId] ?? {};
      const next = markQuestDone(books[questId] ?? null, questId, childId, Date.now());
      patchRecord(childId, questId, { ...next, scope: questScope });
    },

    proposeFamily: (questId, childId) => {
      const books = get().byChild[childId] ?? {};
      const next = proposeFamilyQuest(books[questId] ?? null, questId, childId, Date.now());
      patchRecord(childId, questId, next);
    },

    confirmRequest: (questId, childId, rewardIds) => {
      const books = get().byChild[childId] ?? {};
      const current = books[questId];
      if (!current || current.state !== 'awaiting-confirmation') {
        return;
      }
      const next = confirmQuest(current, Date.now());
      if (next.state !== 'completed') {
        return;
      }
      patchRecord(childId, questId, next);
      // The record is complete; crediting the rewards turns on progression's idempotency so a
      // replay (restart, offline retry) can never grant them twice.
      useProgressionStore.getState().recordQuestCompletion(questId, rewardIds, childId);
    },
  };
});

export function selectQuestForChild(
  state: QuestStore,
  childId: string | null,
  questId: string,
): QuestRecord | null {
  if (!childId) {
    return null;
  }
  return state.byChild[childId]?.[questId] ?? null;
}

/** Replacement cache for startup hydration. */
export function hydrateQuestStore(byChild: Record<string, Record<string, QuestRecord>>): void {
  useQuestStore.getState().hydrate(byChild);
}
