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
 * Applies a completed session's rewards exactly once. Re-render, navigation, an app restart, an
 * offline replay, or a sync retry that replays the same `sessionId` returns the state unchanged, so
 * points, stars, diamonds, gifts, plays, collected rewards, achievements, and bests never double.
 */
export function applySessionOutcome(
  state: ProgressionState,
  outcome: SessionOutcome,
  pack: ContentPack,
): ProgressionState {
  if (hasProcessedSession(state, outcome.sessionId)) {
    return state;
  }

  const stars = starsForAccuracy(outcome.accuracy);
  const xp = xpForOutcome(outcome);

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
    completedSessionIds: [...state.completedSessionIds, outcome.sessionId].slice(
      -MAX_PROCESSED_SESSIONS,
    ),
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
