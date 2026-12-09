import type { ContentPack, LevelDefinition } from '@/data/model/content';
import { levelsForGame } from '@/game';
import { levelIsUnlocked } from '@/progression/unlocks';
import type { ProgressionState } from '@/progression/types';

import { levelMastery, REVIEW_ACCURACY } from '@/adaptive/rules';

export type RecommendationReason = 'first' | 'next' | 'practice' | 'review';

export interface LevelRecommendation {
  level: LevelDefinition;
  reason: RecommendationReason;
}

function mostRecentlyCompleted(
  state: ProgressionState,
  gameId: string,
  levels: LevelDefinition[],
): LevelDefinition | undefined {
  let mostRecent: LevelDefinition | undefined;
  let mostRecentAt = -1;
  for (const level of levels) {
    const completedAt = state.games[gameId]?.levels[level.id]?.lastCompletedAt ?? -1;
    if (completedAt > mostRecentAt) {
      mostRecent = level;
      mostRecentAt = completedAt;
    }
  }
  return mostRecentAt >= 0 ? mostRecent : undefined;
}

export function recommendLevel(
  pack: ContentPack,
  state: ProgressionState,
  gameId: string,
): LevelRecommendation | null {
  const levels = levelsForGame(pack, gameId);
  if (levels.length === 0) {
    return null;
  }

  if ((state.games[gameId]?.plays ?? 0) === 0) {
    return { level: levels[0], reason: 'first' };
  }

  const recent = mostRecentlyCompleted(state, gameId, levels);
  const recentProgress = recent ? state.games[gameId]?.levels[recent.id] : undefined;
  if (recent && (recentProgress?.bestAccuracy ?? 0) < REVIEW_ACCURACY) {
    return { level: recent, reason: 'review' };
  }

  for (const level of levels) {
    if (!levelIsUnlocked(pack, state, level)) {
      continue;
    }
    if (!levelMastery(state, gameId, level.id).mastered) {
      const played = (state.games[gameId]?.levels[level.id]?.plays ?? 0) > 0;
      return { level, reason: played ? 'practice' : 'next' };
    }
  }

  const topUnlocked = [...levels].reverse().find((level) => levelIsUnlocked(pack, state, level));
  return topUnlocked ? { level: topUnlocked, reason: 'practice' } : null;
}
