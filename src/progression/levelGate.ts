import type { ContentPack, LevelDefinition } from '@/data/model/content';

import type { ProgressionState } from '@/progression/types';

/**
 * Levels 1-10 are free and follow normal progression. Every level past that is gated behind its own
 * rewarded unlock, so a single rewarded view never opens the levels after it. The limit is a named
 * constant on purpose: there is no encoded maximum level count, so "100 levels" is authoring
 * (`npm run content:levels -- --up-to 100`), not a change to this rule.
 */
export const FREE_LEVEL_LIMIT = 10;

export type LevelAccess = 'free' | 'unlocked' | 'gated' | 'locked';

export function levelsForGame(pack: ContentPack, gameId: string): LevelDefinition[] {
  return pack.levels.filter((level) => level.gameId === gameId).sort((a, b) => a.order - b.order);
}

export function findLevel(pack: ContentPack, levelId: string): LevelDefinition | null {
  return pack.levels.find((level) => level.id === levelId) ?? null;
}

export function hasRewardedUnlock(state: ProgressionState, levelId: string): boolean {
  return state.rewardedUnlocks.includes(levelId);
}

function previousLevelPlayed(
  pack: ContentPack,
  state: ProgressionState,
  level: LevelDefinition,
): boolean {
  if (level.order <= 1) {
    return true;
  }
  const previous = pack.levels.find(
    (entry) => entry.gameId === level.gameId && entry.order === level.order - 1,
  );
  if (!previous) {
    return false;
  }
  return (state.games[level.gameId]?.levels[previous.id]?.plays ?? 0) >= 1;
}

/**
 * The single source of truth for whether a child may start a level:
 * - `free`     — within the free range, ready to play
 * - `unlocked` — past the free range, its own reward unlock is recorded
 * - `gated`    — past the free range, still needs its own reward unlock
 * - `locked`   — the previous level has not been played yet
 */
export function levelAccess(
  pack: ContentPack,
  state: ProgressionState,
  level: LevelDefinition,
): LevelAccess {
  if (level.order <= FREE_LEVEL_LIMIT) {
    return previousLevelPlayed(pack, state, level) ? 'free' : 'locked';
  }
  if (!hasRewardedUnlock(state, level.id)) {
    return 'gated';
  }
  return previousLevelPlayed(pack, state, level) ? 'unlocked' : 'locked';
}

export function levelIsAccessible(
  pack: ContentPack,
  state: ProgressionState,
  level: LevelDefinition,
): boolean {
  const access = levelAccess(pack, state, level);
  return access === 'free' || access === 'unlocked';
}

export function levelIsUnlocked(
  pack: ContentPack,
  state: ProgressionState,
  level: LevelDefinition,
): boolean {
  return levelIsAccessible(pack, state, level);
}

export function levelPlays(state: ProgressionState, gameId: string, levelId: string): number {
  return state.games[gameId]?.levels[levelId]?.plays ?? 0;
}

export function levelHasBeenPlayed(
  state: ProgressionState,
  gameId: string,
  levelId: string,
): boolean {
  return levelPlays(state, gameId, levelId) >= 1;
}

export function isGameComplete(
  pack: ContentPack,
  state: ProgressionState,
  gameId: string,
): boolean {
  const levels = levelsForGame(pack, gameId);
  return levels.length > 0 && levels.every((level) => levelHasBeenPlayed(state, gameId, level.id));
}

export function unlockedLevelCount(pack: ContentPack, state: ProgressionState, gameId: string) {
  return pack.levels.filter(
    (level) => level.gameId === gameId && levelIsAccessible(pack, state, level),
  ).length;
}

export function totalLevelCount(pack: ContentPack, gameId: string) {
  return pack.levels.filter((level) => level.gameId === gameId).length;
}

export interface RecommendedLevel {
  level: LevelDefinition | null;
  access: LevelAccess;
  /** True when every level of the game has been played at least once. */
  isComplete: boolean;
  /**
   * True when the child cannot play this level yet and has to watch a reward first. Drives the World
   * caption ("Play now" vs "Unlock with a reward") and keeps the choice of words out of the UI layer.
   */
  needsReward: boolean;
}

/**
 * The level a game's action should start, in priority order:
 * 1. the first level the child may play and has not played yet — what "Play now" resumes;
 * 2. otherwise the first level they cannot play — what the reward prompt is working towards;
 * 3. otherwise the last level, because the game is finished.
 */
export function recommendedLevel(
  pack: ContentPack,
  state: ProgressionState,
  gameId: string,
): RecommendedLevel {
  const levels = levelsForGame(pack, gameId);
  if (levels.length === 0) {
    return { level: null, access: 'locked', isComplete: true, needsReward: false };
  }
  const nextUnplayed = levels.find(
    (level) =>
      levelIsAccessible(pack, state, level) && !levelHasBeenPlayed(state, gameId, level.id),
  );
  if (nextUnplayed) {
    return {
      level: nextUnplayed,
      access: levelAccess(pack, state, nextUnplayed),
      isComplete: false,
      needsReward: false,
    };
  }
  const firstBlocked = levels.find((level) => !levelIsAccessible(pack, state, level));
  if (firstBlocked) {
    const access = levelAccess(pack, state, firstBlocked);
    return { level: firstBlocked, access, isComplete: false, needsReward: access === 'gated' };
  }
  const last = levels.at(-1) as LevelDefinition;
  return {
    level: last,
    access: levelAccess(pack, state, last),
    isComplete: true,
    needsReward: false,
  };
}

/**
 * The level to start when a play request does not name one: the first playable level the child has
 * not finished yet, or the most recently playable level if they have played all of them. Never
 * returns a locked or gated level, so a stale link cannot skip the gate, and a child who finished the
 * free range is not sent back to level 1.
 */
export function nextPlayableLevel(
  pack: ContentPack,
  state: ProgressionState,
  gameId: string,
): LevelDefinition | null {
  const levels = levelsForGame(pack, gameId);
  const nextUnplayed = levels.find(
    (level) =>
      levelIsAccessible(pack, state, level) && !levelHasBeenPlayed(state, gameId, level.id),
  );
  if (nextUnplayed) {
    return nextUnplayed;
  }
  const playable = levels.filter((level) => levelIsAccessible(pack, state, level));
  return playable.at(-1) ?? null;
}
