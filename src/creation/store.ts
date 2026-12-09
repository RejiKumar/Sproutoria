import { create } from 'zustand';

import { useAuthStore } from '@/auth/store';
import { creationIdFrom, type Creation, type CreationDraft } from '@/creation/types';
import { persistCreation } from '@/creation/persistence';

interface ChildCreations {
  /** The active child's creations, most recent first. Disk order is created_at DESC. */
  byChild: Record<string, Creation[]>;
  isHydrated: boolean;
}

interface CreationStore extends ChildCreations {
  hydrate: (byChild: Record<string, Creation[]>) => void;
  /** Saves a new creation for the active child. Deterministic, offline, fire-and-forget persistence. */
  saveCreation: (draft: CreationDraft) => void;
}

/**
 * Child-scoped creation store. A creation is genuinely new data the child produced, so unlike the
 * museum it is persisted, not derived — but the same idempotency key (creation id) means re-saving
 * never duplicates. Hydration is defensive upstream (`creationFromRow` discards malformed rows), and
 * reads only expose the active child's creations as the surface contract.
 */
export const useCreationStore = create<CreationStore>()((set, get) => ({
  byChild: {},
  isHydrated: false,

  hydrate: (byChild) => set({ byChild, isHydrated: true }),

  saveCreation: (draft) => {
    const parentUid =
      useAuthStore.getState().status === 'signedIn' ? useAuthStore.getState().uid : null;
    const now = Date.now();
    const creation: Creation = {
      id: creationIdFrom(draft, now),
      ...draft,
      createdAt: now,
    };
    set((state) => {
      const list = [creation, ...(state.byChild[draft.childId] ?? [])];
      return { byChild: { ...state.byChild, [draft.childId]: list } };
    });
    void persistCreation(parentUid ?? '', creation);
  },
}));

/** The active child's creations, most recent first. */
export function selectChildCreations(state: CreationStore, childId: string | null): Creation[] {
  if (!childId) {
    return [];
  }
  return state.byChild[childId] ?? [];
}

/** Replaces the cache with local persistence state (startup hydration). */
export function hydrateCreationStore(byChild: Record<string, Creation[]>): void {
  useCreationStore.getState().hydrate(byChild);
}
