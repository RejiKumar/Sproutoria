import { create } from 'zustand';

import { useAuthStore } from '@/auth/store';
import { demonstratedMisconceptionsFromResult } from '@/adaptive/demonstrated';
import type { ContentPack } from '@/data/model/content';
import { persistProgressAfterOutcome, persistProgressState } from '@/db/persistence';
import type { SessionResult } from '@/game/types';
import {
  applyAdventureCompletion,
  applyQuestCompletion,
  applySessionOutcome,
  applyTeachCompletion,
  emptyProgression,
  markLevelStarted,
  markRewardUnlock,
  outcomeFromResult,
} from '@/progression';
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
  markStarted: (levelId: string, childId: string | null, startedAt?: number) => void;
  recordUnlock: (levelId: string, childId: string | null, unlockedAt?: number) => void;
  recordOutcome: (outcome: SessionOutcome, pack: ContentPack, childId: string | null) => void;
  recordResult: (
    result: SessionResult,
    pack: ContentPack,
    childId: string | null,
    completedAt?: number,
  ) => void;
  /**
   * Marks an adventure completed and grants its rewards. Durable and idempotent: the grant is keyed
   * on `completedAdventureIds`, and no session row is written because an adventure has no level.
   * `persistProgressState` is the same writer `recordUnlock` uses, so the completed story and its
   * rewards survive a restart exactly once.
   */
  recordAdventureCompletion: (
    adventureId: string,
    rewardIds: readonly string[],
    childId: string | null,
    completedAt?: number,
  ) => void;
  /**
   * Grants a quest's rewards through the parent-confirmation path. The quest store drives the
   * child→pending→confirmed lifecycle; this action is the one moment progression gets touched, so the
   * "only a parent can credit a quest" rule is enforced by where this is called from, and the grant
   * itself is idempotent on `completedQuestIds` like the adventure grant.
   */
  recordQuestCompletion: (
    questId: string,
    rewardIds: readonly string[],
    childId: string | null,
    completedAt?: number,
  ) => void;
  /**
   * Records that the child finished a Teach Sprout prompt set. Only the authored prompt-set id is
   * stored — never the child's words — keyed idempotently on `taughtPromptIds`.
   */
  recordTeachCompletion: (
    promptSetId: string,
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

  /**
   * Marks a level as opened, so `in-progress` survives a restart. The world derives its state from
   * persisted progression, so a start that lived only in memory would make the `in-progress` access
   * state unobservable after a relaunch and would silently drop the child back to `free`. No session
   * row is written because nothing has been played yet; `recordOutcome` writes the completion and
   * drops the id.
   */
  markStarted: (levelId, childId, startedAt = Date.now()) => {
    if (!childId) {
      return;
    }
    const current = normaliseProgression(
      useProgressionStore.getState().progressByChild[childId] ?? emptyProgression(),
    );
    const next = markLevelStarted(current, levelId);
    if (next === current) {
      return;
    }
    set((state: ProgressionStore) => ({
      progressByChild: { ...state.progressByChild, [childId]: next },
    }));
    void persistProgressState({
      parentUid: currentParentUid(),
      childId,
      nextState: next,
      changedAt: startedAt,
    }).catch(() => undefined);
  },

  /**
   * Records that a level's reward gate has been satisfied. Like `markStarted` this is persisted and
   * idempotent: an unlock is a durable decision a parent made, so losing it on restart would
   * silently re-lock a level the child had already been given. No session row is written because
   * nothing was played.
   */
  recordUnlock: (levelId, childId, unlockedAt = Date.now()) => {
    if (!childId) {
      return;
    }
    const current = normaliseProgression(
      useProgressionStore.getState().progressByChild[childId] ?? emptyProgression(),
    );
    const next = markRewardUnlock(current, levelId);
    if (next === current) {
      // Already unlocked: no write, no persistence, no second record.
      return;
    }
    set((state: ProgressionStore) => ({
      progressByChild: { ...state.progressByChild, [childId]: next },
    }));
    void persistProgressState({
      parentUid: currentParentUid(),
      childId,
      nextState: next,
      changedAt: unlockedAt,
    }).catch(() => undefined);
  },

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
    const demonstratedTags = demonstratedMisconceptionsFromResult(pack, result);
    const current = normaliseProgression(
      useProgressionStore.getState().progressByChild[childId] ?? emptyProgression(),
    );
    const next = applySessionOutcome(current, outcome, pack, demonstratedTags);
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

  recordAdventureCompletion: (adventureId, rewardIds, childId, completedAt = Date.now()) => {
    if (!childId) {
      return;
    }
    const current = normaliseProgression(
      useProgressionStore.getState().progressByChild[childId] ?? emptyProgression(),
    );
    const next = applyAdventureCompletion(current, adventureId, rewardIds, completedAt);
    if (next === current) {
      // Adventure already completed: no write, no persistence, no second grant.
      return;
    }
    set((state) => ({
      progressByChild: { ...state.progressByChild, [childId]: next },
    }));
    void persistProgressState({
      parentUid: currentParentUid(),
      childId,
      nextState: next,
      changedAt: completedAt,
    }).catch(() => undefined);
  },

  recordQuestCompletion: (questId, rewardIds, childId, completedAt = Date.now()) => {
    if (!childId) {
      return;
    }
    const current = normaliseProgression(
      useProgressionStore.getState().progressByChild[childId] ?? emptyProgression(),
    );
    const next = applyQuestCompletion(current, questId, rewardIds, completedAt);
    if (next === current) {
      // Quest already credited: no write, no persistence, no second grant.
      return;
    }
    set((state) => ({
      progressByChild: { ...state.progressByChild, [childId]: next },
    }));
    void persistProgressState({
      parentUid: currentParentUid(),
      childId,
      nextState: next,
      changedAt: completedAt,
    }).catch(() => undefined);
  },

  recordTeachCompletion: (promptSetId, childId, completedAt = Date.now()) => {
    if (!childId) {
      return;
    }
    const current = normaliseProgression(
      useProgressionStore.getState().progressByChild[childId] ?? emptyProgression(),
    );
    const next = applyTeachCompletion(current, promptSetId, completedAt);
    if (next === current) {
      // Already taught back: no write, no persistence, no duplicate record.
      return;
    }
    set((state) => ({
      progressByChild: { ...state.progressByChild, [childId]: next },
    }));
    void persistProgressState({
      parentUid: currentParentUid(),
      childId,
      nextState: next,
      changedAt: completedAt,
    }).catch(() => undefined);
  },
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
