import { create } from 'zustand';

import type { AdventureDefinition, ContentPack } from '@/data/model/content';
import { adventureStageSessionId } from '@/adventure/ids';
import type { PersistedAdventure } from '@/adventure/persistence';
import { restoreAdventure, toPersistedAdventure } from '@/adventure/persistence';
import {
  initialAdventureState,
  reduceAdventure,
  type AdventureEvent,
  type AdventureState,
} from '@/adventure/runner';
import { persistAdventureRun } from '@/adventure/storePersistence';
import type { ProgressionState } from '@/progression/types';
import type { SubmittedAnswer } from '@/game/types';
import { useAuthStore } from '@/auth/store';

/**
 * The events screens may dispatch. `start` and `advance` deliberately carry no `sessionId`: the id is
 * a pure function of (child, adventure, stage), so only the store — the caller — ever touches it.
 * Keeping it out of this type is what guarantees a screen cannot accidentally mint a session id that
 * forgets one of those three parts and breaks the idempotency key.
 */
export type AdventureAction =
  | { type: 'start'; now?: number }
  | { type: 'begin-questions' }
  | { type: 'submit-answer'; answer: SubmittedAnswer; now?: number }
  | { type: 'advance'; now?: number }
  | { type: 'enter-finale' }
  | { type: 'complete-finale'; now?: number }
  | { type: 'abandon' };

/**
 * The transient adventure cache, mirroring how the progression store treats its own state.
 *
 * What is *stored* here is the persisted snapshot (same shape `adventureRuns` writes to SQLite):
 * questions are intentionally absent, so the snapshot is small and content-safe. Live `AdventureState`
 * is derived through `restoreAdventure(pack, progress, adventure, snapshot)` by the screens — this is
 * exactly the round-trip a cold restart takes, so an in-flight run and a restored run can never drift
 * apart. A run left mid-stage therefore costs no more than a JSON blob in memory and one SQLite row on
 * disk.
 *
 * Session ids are supplied by the store — the caller, as the reducer contract demands — and are pure
 * functions of (child, adventure, stage), so the same stage always replays with the same idempotency
 * key.
 */
export interface AdventureStore {
  isHydrated: boolean;
  /** childId → adventureId → persisted run snapshot. */
  runsByChild: Record<string, Record<string, PersistedAdventure>>;
  hydrate: (entries: Record<string, Record<string, PersistedAdventure>>) => void;
  /** Apply one deterministic event to the current (or a fresh) run and persist the result. */
  dispatch: (input: {
    pack: ContentPack;
    progress: ProgressionState;
    adventure: AdventureDefinition;
    childId: string | null;
    event: AdventureAction;
  }) => void;
}

function currentParentUid(): string | null {
  const auth = useAuthStore.getState();
  return auth.status === 'signedIn' ? auth.uid : null;
}

/** Supplies the deterministic session id the reducer requires, never minting a real one. */
function withCallerSessionId(
  adventure: AdventureDefinition,
  restored: AdventureState,
  childId: string,
  event: AdventureAction,
): AdventureEvent {
  if (event.type === 'start') {
    const first = adventure.stages[0];
    if (!first) {
      return { ...event, sessionId: '' };
    }
    return { ...event, sessionId: adventureStageSessionId(childId, adventure.id, first.id) };
  }
  if (event.type === 'advance') {
    const next = adventure.stages[restored.stageIndex + 1];
    if (!next) {
      return { ...event, sessionId: '' };
    }
    return { ...event, sessionId: adventureStageSessionId(childId, adventure.id, next.id) };
  }
  return event;
}

export const useAdventureStore = create<AdventureStore>()((set) => ({
  isHydrated: false,
  runsByChild: {},

  hydrate: (entries) => set({ runsByChild: entries, isHydrated: true }),

  dispatch: ({ pack, progress, adventure, childId, event }) => {
    if (!childId) {
      return;
    }
    const state = useAdventureStore.getState();
    const persisted = state.runsByChild[childId]?.[adventure.id];
    const restored =
      persisted === undefined
        ? initialAdventureState(adventure)
        : (restoreAdventure(pack, progress, adventure, persisted) ??
          initialAdventureState(adventure));
    const eventWithSessionId = withCallerSessionId(adventure, restored, childId, event);
    const next = reduceAdventure(pack, progress, adventure, restored, eventWithSessionId);
    if (next === restored) {
      return;
    }
    const snapshot = toPersistedAdventure(next);
    set((storeState) => {
      const childRuns = { ...(storeState.runsByChild[childId] ?? {}) };
      childRuns[adventure.id] = snapshot;
      return { runsByChild: { ...storeState.runsByChild, [childId]: childRuns } };
    });
    void persistAdventureRun(
      currentParentUid(),
      childId,
      snapshot,
      next.startedAt ?? Date.now(),
    ).catch(() => undefined);
  },
}));

/** The persisted snapshot for a run, or `undefined` when the child never opened the adventure. */
export function selectPersistedRun(
  state: AdventureStore,
  childId: string | null,
  adventureId: string,
): PersistedAdventure | undefined {
  if (!childId) {
    return undefined;
  }
  return state.runsByChild[childId]?.[adventureId];
}

/** Replaces the cache with local persistence state (startup hydration). */
export function hydrateAdventureStore(
  entries: Record<string, Record<string, PersistedAdventure>>,
): void {
  const state = useAdventureStore.getState();
  state.hydrate(entries);
}
