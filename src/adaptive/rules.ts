import type { ProgressionState } from '@/progression/types';

export const MASTERY_PLAYS = 3;
export const MASTERY_ACCURACY = 0.9;
export const REVIEW_ACCURACY = 0.5;

export interface LevelMastery {
  plays: number;
  bestAccuracy: number;
  mastered: boolean;
}

export function levelMastery(
  state: ProgressionState,
  gameId: string,
  levelId: string,
): LevelMastery {
  const progression = state.games[gameId]?.levels[levelId];
  const plays = progression?.plays ?? 0;
  const bestAccuracy = progression?.bestAccuracy ?? 0;
  return {
    plays,
    bestAccuracy,
    mastered: plays >= MASTERY_PLAYS && bestAccuracy >= MASTERY_ACCURACY,
  };
}
