import type { ProgressionState, SessionOutcome } from '@/progression/types';
import { starsForAccuracy, xpForOutcome } from '@/progression';
import { enqueueProgressionSync, enqueueSessionAppend } from '@/sync/outboxWriters';
import { getRepositories, requestAppSync } from '@/sync/runtime';

/**
 * Stable id for a completed session, derived deterministically from the child,
 * game and result fields so that retrying the same append can never duplicate.
 * Collisions (same ms + same score + same correct count for one level) are
 * equivalent sessions anyway, so this is safe.
 */
export function sessionIdFromOutcome(childId: string, outcome: SessionOutcome): string {
  return `${childId}:${outcome.gameId}:${outcome.levelId}:${outcome.completedAt}:${outcome.score}:${outcome.correct}`;
}

export interface PersistOutcomeInput {
  /** Current signed-in parent; when null the change stays fully local + outbox. */
  parentUid: string | null;
  childId: string;
  nextState: ProgressionState;
  outcome: SessionOutcome;
  gameName: string;
}

/**
 * Persists a completed session to local SQLite (progression blob + session row)
 * and enqueues the idempotent cloud ops. Returns immediately from the caller's
 * perspective — the store fires it without awaiting, so gameplay never blocks.
 */
export async function persistProgressAfterOutcome(input: PersistOutcomeInput): Promise<void> {
  const repos = await getRepositories();
  const completedAt = input.outcome.completedAt;
  const { revision } = await repos.progression.upsert(
    input.parentUid ?? '',
    input.childId,
    input.nextState,
    completedAt,
  );
  if (!input.parentUid) {
    return;
  }
  const sessionId = sessionIdFromOutcome(input.childId, input.outcome);
  const row = {
    parentUid: input.parentUid,
    childId: input.childId,
    sessionId,
    gameId: input.outcome.gameId,
    gameName: input.gameName,
    stars: starsForAccuracy(input.outcome.accuracy),
    xp: xpForOutcome(input.outcome),
    completedAt,
  };
  await repos.sessions.upsert(row);
  await enqueueProgressionSync(
    repos,
    input.parentUid,
    input.childId,
    { revision, state: input.nextState },
    completedAt,
  );
  await enqueueSessionAppend(repos, input.parentUid, { ...row }, completedAt);
  requestAppSync();
}

/** Loads every locally stored progression blob for a parent (startup hydration). */
export async function loadProgressionForParent(
  parentUid: string,
): Promise<Record<string, ProgressionState>> {
  const repos = await getRepositories();
  const entries = await repos.progression.getAll(parentUid);
  const byChild: Record<string, ProgressionState> = {};
  for (const entry of entries) {
    byChild[entry.childId] = entry.state;
  }
  return byChild;
}
