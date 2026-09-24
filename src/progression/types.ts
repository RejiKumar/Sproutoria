export interface PrLevelProgress {
  plays: number;
  bestScore: number;
  bestAccuracy: number;
  bestStars: number;
  lastCompletedAt: number | null;
}

export interface PrGameProgress {
  plays: number;
  xpEarned: number;
  starsEarned: number;
  levels: Record<string, PrLevelProgress>;
  lastPlayedAt: number | null;
}

export interface PrSkillPractice {
  plays: number;
  correct: number;
  total: number;
}

export interface PrSession {
  gameId: string;
  gameName: string;
  stars: number;
  xp: number;
  completedAt: number;
}

export interface ProgressionState {
  version: 1;
  totalXp: number;
  totalStars: number;
  games: Record<string, PrGameProgress>;
  collectedRewardIds: string[];
  achievedKeys: string[];
  skills: Record<string, PrSkillPractice>;
  sessions: PrSession[];
  updatedAt: number | null;
}

export interface SessionOutcome {
  gameId: string;
  levelId: string;
  levelOrder: number;
  score: number;
  accuracy: number;
  correct: number;
  total: number;
  rewardedIds: string[];
  completedAt: number;
}

export function emptyProgression(): ProgressionState {
  return {
    version: 1,
    totalXp: 0,
    totalStars: 0,
    games: {},
    collectedRewardIds: [],
    achievedKeys: [],
    skills: {},
    sessions: [],
    updatedAt: null,
  };
}

export function totalPlays(state: ProgressionState): number {
  return Object.values(state.games).reduce((total, game) => total + game.plays, 0);
}

export function hasPlayedGame(state: ProgressionState, gameId: string): boolean {
  return (state.games[gameId]?.plays ?? 0) > 0;
}
