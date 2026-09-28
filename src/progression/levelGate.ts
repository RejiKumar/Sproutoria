import type { ContentPack, LevelDefinition } from '@/data/model/content';

import type { ProgressionState } from '@/progression/types';

/**
 * Levels 1-10 are free and follow normal progression. Every level past that is gated behind its own
 * rewarded unlock, so a single rewarded view never opens the levels after it. The limit is a named
 * constant on purpose: there is no encoded maximum level count, so "100 levels" is authoring
 * (`npm run content:levels -- --up-to 100`), not a change to this rule.
 */
export const FREE_LEVEL_LIMIT = 10;

/**
 * The single source of truth for what is happening to a level, total over its whole lifecycle:
 *
 * - `locked`      — not reachable yet (the previous level has not been played, or its reward is missing)
 * - `gated`       — past the free range and still waiting on its own rewarded unlock
 * - `free`        — inside the free range, never started
 * - `unlocked`    — past the free range, its own reward unlock is recorded, never started
 * - `in-progress` — the child started it and has not finished it
 * - `mastered`    — the child has completed it at least once
 *
 * The value alone is enough to render a level's situation. A screen must branch on this value or on
 * {@link isPlayableAccess}, never by matching a caption or label string: the wording is a
 * presentation choice and the access is the fact.
 */
export type LevelAccess = 'free' | 'in-progress' | 'mastered' | 'unlocked' | 'gated' | 'locked';

/**
 * Access states from which a child may start or continue a level. `in-progress` is included so a
 * child can resume, and `mastered` so replaying for a better star rating stays possible.
 */
const PLAYABLE_ACCESS: ReadonlySet<LevelAccess> = new Set<LevelAccess>([
  'free',
  'in-progress',
  'mastered',
  'unlocked',
]);

/** Whether an access value means the child may start or continue the level. */
export function isPlayableAccess(access: LevelAccess): boolean {
  return PLAYABLE_ACCESS.has(access);
}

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
 * The single source of truth for whether a child may start a level, and for what is already
 * happening there. The state is derived, never stored per level, so it cannot drift from the play
 * history: an interrupted level is `in-progress` because it is in `startedLevelIds` and has no
 * completed play yet, and a level with a completed play is `mastered` even if that id was never
 * recorded as started.
 *
 * Reachability is evaluated first, so a `locked` or `gated` level never reports itself as started:
 * those states mean the child cannot get to it at all, whatever the history says.
 */
export function levelAccess(
  pack: ContentPack,
  state: ProgressionState,
  level: LevelDefinition,
): LevelAccess {
  if (level.order <= FREE_LEVEL_LIMIT) {
    if (!previousLevelPlayed(pack, state, level)) {
      return 'locked';
    }
  } else if (!hasRewardedUnlock(state, level.id)) {
    return 'gated';
  } else if (!previousLevelPlayed(pack, state, level)) {
    return 'locked';
  }

  if (levelHasBeenPlayed(state, level.gameId, level.id)) {
    return 'mastered';
  }
  if (state.startedLevelIds.includes(level.id)) {
    return 'in-progress';
  }
  return level.order <= FREE_LEVEL_LIMIT ? 'free' : 'unlocked';
}

export function levelIsAccessible(
  pack: ContentPack,
  state: ProgressionState,
  level: LevelDefinition,
): boolean {
  return isPlayableAccess(levelAccess(pack, state, level));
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

/** Whether the child has opened this level and not yet finished it. */
export function levelIsInProgress(state: ProgressionState, level: LevelDefinition): boolean {
  return (
    state.startedLevelIds.includes(level.id) && !levelHasBeenPlayed(state, level.gameId, level.id)
  );
}

/** Every level the child has started and not finished, in pack order, for a resume affordance. */
export function inProgressLevelIds(pack: ContentPack, state: ProgressionState): string[] {
  return pack.levels.filter((level) => levelIsInProgress(state, level)).map((level) => level.id);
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
