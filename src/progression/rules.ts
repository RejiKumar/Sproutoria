import type { ContentPack } from '@/data/model/content';
import type { SessionResult } from '@/game/types';

import { achievementsEarned } from '@/progression/achievements';
import type { ProgressionState, SessionOutcome } from '@/progression/types';

export const MAX_SESSION_LOG = 20;

/**
 * How many completed session ids are remembered for idempotency. Bounded so the persisted blob
 * cannot grow without limit; a session id older than this window is treated as new, which only
 * matters for replays far outside a normal play session.
 */
export const MAX_PROCESSED_SESSIONS = 50;

export function starsForAccuracy(accuracy: number): number {
  if (accuracy >= 0.9) {
    return 3;
  }
  if (accuracy >= 0.5) {
    return 2;
  }
  return 1;
}

export function xpForOutcome(outcome: SessionOutcome): number {
  return outcome.score + outcome.correct * 5 + outcome.rewardedIds.length * 15;
}

export function outcomeFromResult(result: SessionResult, completedAt = Date.now()): SessionOutcome {
  const correct = result.attempts.filter((attempt) => attempt.correct).length;
  return {
    gameId: result.gameId,
    levelId: result.levelId,
    levelOrder: result.levelOrder,
    score: result.score,
    accuracy: result.accuracy,
    correct,
    total: result.attempts.length,
    rewardedIds: result.rewarded.map((reward) => reward.id),
    completedAt,
    sessionId: result.sessionId,
  };
}

export function hasProcessedSession(state: ProgressionState, sessionId: string): boolean {
  return state.completedSessionIds.includes(sessionId);
}

/**
 * Records that a child opened a level, so the level can report `in-progress` and offer a resume.
 * Pure and additive: the id is added at most once, and nothing else about the state changes, so
 * calling it repeatedly while a session is re-rendered cannot grow the blob.
 */
export function markLevelStarted(state: ProgressionState, levelId: string): ProgressionState {
  if (state.startedLevelIds.includes(levelId)) {
    return state;
  }
  return { ...state, startedLevelIds: [...state.startedLevelIds, levelId] };
}

/**
 * Records that a level's reward gate has been satisfied, so `levelAccess` can offer the level
 * instead of reporting it `gated`. Pure and idempotent in the same way as `markLevelStarted`: the id
 * is added at most once and nothing else changes, so a double tap, a re-render, or a replayed sync
 * cannot record the same unlock twice. It is the single place a gate becomes open, so whichever
 * provider earns the reward — a rewarded ad, or a parent's confirmation — writes the same field and
 * no screen has to know which.
 */
export function markRewardUnlock(state: ProgressionState, levelId: string): ProgressionState {
  if (state.rewardedUnlocks.includes(levelId)) {
    return state;
  }
  return { ...state, rewardedUnlocks: [...state.rewardedUnlocks, levelId] };
}

/**
 * Applies a completed session's rewards exactly once. Re-render, navigation, an app restart, an
 * offline replay, or a sync retry that replays the same `sessionId` returns the state unchanged, so
 * points, stars, diamonds, gifts, plays, collected rewards, achievements, and bests never double.
 *
 * `demonstratedTags` are misconception tags the completed session demonstrated, drawn from the
 * pack's canonical skill DNA. They are merged into `demonstratedMisconceptionTags` as a unique set
 * in first-seen order, so a tag is recorded once no matter how often it is demonstrated and the
 * store can treat the list as append-only without racing.
 */
export function applySessionOutcome(
  state: ProgressionState,
  outcome: SessionOutcome,
  pack: ContentPack,
  demonstratedTags: string[] = [],
): ProgressionState {
  if (hasProcessedSession(state, outcome.sessionId)) {
    return state;
  }

  const stars = starsForAccuracy(outcome.accuracy);
  const xp = xpForOutcome(outcome);

  const demonstratedMisconceptionTags = [...state.demonstratedMisconceptionTags];
  for (const tag of demonstratedTags) {
    if (!demonstratedMisconceptionTags.includes(tag)) {
      demonstratedMisconceptionTags.push(tag);
    }
  }

  const game = state.games[outcome.gameId] ?? {
    plays: 0,
    xpEarned: 0,
    starsEarned: 0,
    levels: {},
    lastPlayedAt: null,
  };
  const level = game.levels[outcome.levelId] ?? {
    plays: 0,
    bestScore: 0,
    bestAccuracy: 0,
    bestStars: 0,
    lastCompletedAt: null,
  };

  const nextGame = {
    plays: game.plays + 1,
    xpEarned: game.xpEarned + xp,
    starsEarned: game.starsEarned + stars,
    levels: {
      ...game.levels,
      [outcome.levelId]: {
        plays: level.plays + 1,
        bestScore: Math.max(level.bestScore, outcome.score),
        bestAccuracy: Math.max(level.bestAccuracy, outcome.accuracy),
        bestStars: Math.max(level.bestStars, stars),
        lastCompletedAt: outcome.completedAt,
      },
    },
    lastPlayedAt: outcome.completedAt,
  };

  const collectedRewardIds = [...state.collectedRewardIds];
  for (const rewardId of outcome.rewardedIds) {
    if (!collectedRewardIds.includes(rewardId)) {
      collectedRewardIds.push(rewardId);
    }
  }

  const skills = { ...state.skills };
  const skillIds = pack.games.find((definition) => definition.id === outcome.gameId)?.skillIds;
  for (const skillId of skillIds ?? []) {
    const current = skills[skillId] ?? { plays: 0, correct: 0, total: 0 };
    skills[skillId] = {
      plays: current.plays + 1,
      correct: current.correct + outcome.correct,
      total: current.total + outcome.total,
    };
  }

  const next: ProgressionState = {
    ...state,
    totalXp: state.totalXp + xp,
    totalStars: state.totalStars + stars,
    games: { ...state.games, [outcome.gameId]: nextGame },
    collectedRewardIds,
    skills,
    demonstratedMisconceptionTags,
    completedSessionIds: [...state.completedSessionIds, outcome.sessionId].slice(
      -MAX_PROCESSED_SESSIONS,
    ),
    // Finishing a level ends its in-progress state. The id is removed rather than left behind so
    // `inProgressLevelIds` can never offer to resume something already completed.
    startedLevelIds: state.startedLevelIds.filter((id) => id !== outcome.levelId),
    sessions: [
      ...state.sessions,
      {
        gameId: outcome.gameId,
        gameName:
          pack.games.find((definition) => definition.id === outcome.gameId)?.name ?? outcome.gameId,
        stars,
        xp,
        completedAt: outcome.completedAt,
        sessionId: outcome.sessionId,
      },
    ].slice(-MAX_SESSION_LOG),
    updatedAt: outcome.completedAt,
  };
  next.achievedKeys = achievementsEarned(pack, next).map((achievement) => achievement.key);
  return next;
}
