import type { AdventureDefinition, ContentPack } from '@/data/model/content';

import { questionsForLevel } from '@/game/content';
import type { PlaySession } from '@/game/types';
import type { ProgressionState } from '@/progression/types';

import { isAdventureResumable, type AdventureStageRun, type AdventureState } from './runner';

/**
 * Storage keys keep the `wondersprout/` prefix even though the app is Sproutoria: the prefix is a
 * historical identifier, not a brand string, and renaming it would orphan every existing install's
 * progress.
 */
export const ADVENTURE_STORAGE_KEY = 'wondersprout/adventures/v1';

export function adventureStorageKey(childId: string, adventureId: string): string {
  return `${ADVENTURE_STORAGE_KEY}/${childId}/${adventureId}`;
}

/**
 * A stage run as stored: the session's progress, but not its copy of the questions.
 *
 * Questions are content, not progress. Persisting them would duplicate the pack in every in-flight
 * adventure, and would let a resumed run answer against wording the app has since replaced. They are
 * re-read from the pack on restore instead, so an interrupted child always resumes on current
 * content while keeping the session id — and therefore the idempotency key — exactly as it was.
 */
export type PersistedStageRun = Omit<AdventureStageRun, 'session'> & {
  session: Omit<PlaySession, 'questions'>;
};

/** The full stored shape. `rewards` is omitted: it is derived from the adventure on completion. */
export type PersistedAdventure = Omit<AdventureState, 'rewards' | 'current'> & {
  current: PersistedStageRun | null;
};

export function toPersistedAdventure(state: AdventureState): PersistedAdventure {
  const { rewards: _rewards, current, ...rest } = state;
  if (!current) {
    return { ...rest, current: null };
  }
  const { questions: _questions, ...session } = current.session;
  return {
    ...rest,
    current: {
      stageId: current.stageId,
      gameId: current.gameId,
      levelId: current.levelId,
      title: current.title,
      narrative: current.narrative,
      session,
    },
  };
}

/** Structural guard for values read back from storage, which are untrusted until proven otherwise. */
export function isPersistedAdventure(value: unknown): value is PersistedAdventure {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<PersistedAdventure>;
  return (
    typeof candidate.adventureId === 'string' &&
    typeof candidate.phase === 'string' &&
    typeof candidate.stageIndex === 'number' &&
    typeof candidate.stageCount === 'number' &&
    Array.isArray(candidate.stages)
  );
}

/**
 * Rebuilds an interrupted adventure, or returns `null` when there is nothing worth resuming.
 *
 * `null` is the caller's cue to start fresh or to offer a restart; it is never a silent cold start in
 * the middle of a run, because a child who was two questions from the end of a stage must not lose
 * that to a re-mount.
 *
 * Three things make a snapshot unusable, and all three are checked rather than assumed: it belongs to
 * a different adventure, the authored content has changed underneath it (a different stage count, or
 * a stage id that no longer matches the position), or the in-flight stage is missing entirely. Content
 * changes are the reason this re-reads the pack instead of trusting the stored copy.
 */
export function restoreAdventure(
  pack: ContentPack,
  progress: ProgressionState,
  adventure: AdventureDefinition,
  persisted: unknown,
): AdventureState | null {
  if (!isPersistedAdventure(persisted)) {
    return null;
  }
  if (persisted.adventureId !== adventure.id || persisted.stageCount !== adventure.stages.length) {
    return null;
  }
  // A finished or abandoned run is not resumed — the child is offered a fresh start instead, which is
  // the only way an abandoned adventure could ever come back — never a silent grant of its rewards. A
  // run sitting in the finale *is* restored, though: every stage is already complete and the child
  // only needs to press the finish action, so bouncing them back to not-started would strand them.
  if (!isAdventureResumable({ ...persisted, rewards: [] } as AdventureState)) {
    if (persisted.phase === 'complete' || persisted.phase === 'abandoned') {
      return { ...(persisted as AdventureState), rewards: [] };
    }
    if (persisted.phase === 'finale') {
      return { ...(persisted as AdventureState), rewards: [], current: null };
    }
    return null;
  }

  const authored = adventure.stages[persisted.stageIndex];
  const run = persisted.current;
  if (!authored || !run || run.stageId !== authored.id) {
    return null;
  }
  const level = pack.levels.find((entry) => entry.id === run.levelId);
  if (!level) {
    return null;
  }
  return {
    ...(persisted as AdventureState),
    rewards: [],
    current: { ...run, session: { ...run.session, questions: questionsForLevel(pack, level) } },
  };
}
