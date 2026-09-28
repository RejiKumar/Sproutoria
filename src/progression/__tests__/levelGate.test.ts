import { describe, expect, it } from '@jest/globals';

import type { ContentPack, LevelDefinition } from '@/data/model/content';
import {
  findLevel,
  FREE_LEVEL_LIMIT,
  hasRewardedUnlock,
  inProgressLevelIds,
  isGameComplete,
  isPlayableAccess,
  levelAccess,
  levelHasBeenPlayed,
  levelIsAccessible,
  levelIsInProgress,
  levelPlays,
  levelsForGame,
  nextPlayableLevel,
  recommendedLevel,
  totalLevelCount,
  unlockedLevelCount,
} from '@/progression/levelGate';
import { applySessionOutcome, markLevelStarted } from '@/progression/rules';
import { emptyProgression, type ProgressionState, type SessionOutcome } from '@/progression/types';

import { buildPack } from './fixtures';

/** A pack with `count` levels for game-count so the gated range is reachable. */
function packWithLevels(count: number): ContentPack {
  const pack = buildPack();
  const levels: LevelDefinition[] = [];
  for (let order = 1; order <= count; order += 1) {
    levels.push({
      id: `level-count-${order}`,
      gameId: 'game-count',
      order,
      questionIds: [],
      difficulty: 1,
    });
  }
  return { ...pack, levels };
}

let counter = 0;

function outcomeFor(levelId: string, levelOrder: number): SessionOutcome {
  counter += 1;
  return {
    gameId: 'game-count',
    levelId,
    levelOrder,
    score: 100,
    accuracy: 1,
    correct: 1,
    total: 1,
    rewardedIds: [],
    completedAt: counter,
    sessionId: `gate-session-${counter}`,
  };
}

/** Plays every level from 1 up to and including `upTo`. */
function playedUpTo(pack: ContentPack, upTo: number): ProgressionState {
  let state = emptyProgression();
  for (let order = 1; order <= upTo; order += 1) {
    state = applySessionOutcome(state, outcomeFor(`level-count-${order}`, order), pack);
  }
  return state;
}

function withUnlock(state: ProgressionState, levelId: string): ProgressionState {
  return state.rewardedUnlocks.includes(levelId)
    ? state
    : { ...state, rewardedUnlocks: [...state.rewardedUnlocks, levelId] };
}

describe('FREE_LEVEL_LIMIT', () => {
  it('is a named constant equal to 10, not 100', () => {
    expect(FREE_LEVEL_LIMIT).toBe(10);
  });
});

describe('levelAccess', () => {
  const pack = packWithLevels(12);

  it('gives level 1 for free', () => {
    const level = findLevel(pack, 'level-count-1');
    expect(levelAccess(pack, emptyProgression(), level!)).toBe('free');
    expect(levelIsAccessible(pack, emptyProgression(), level!)).toBe(true);
  });

  it('follows normal progression inside the free range', () => {
    const level2 = findLevel(pack, 'level-count-2')!;
    expect(levelAccess(pack, emptyProgression(), level2)).toBe('locked');
    expect(levelAccess(pack, playedUpTo(pack, 1), level2)).toBe('free');
    const level4 = findLevel(pack, 'level-count-4')!;
    expect(levelAccess(pack, playedUpTo(pack, 1), level4)).toBe('locked');
  });

  it('gates every level past the free limit', () => {
    const level11 = findLevel(pack, 'level-count-11')!;
    const level12 = findLevel(pack, 'level-count-12')!;
    const state = playedUpTo(pack, 10);
    expect(levelAccess(pack, state, level11)).toBe('gated');
    expect(levelAccess(pack, state, level12)).toBe('gated');
    expect(levelIsAccessible(pack, state, level11)).toBe(false);
  });

  it('opens only the specific level whose unlock is recorded', () => {
    const level11 = findLevel(pack, 'level-count-11')!;
    const level12 = findLevel(pack, 'level-count-12')!;
    let state = playedUpTo(pack, 10);
    state = withUnlock(state, 'level-count-11');
    expect(levelAccess(pack, state, level11)).toBe('unlocked');
    // One reward must not open the levels after it.
    expect(levelAccess(pack, state, level12)).toBe('gated');
  });

  it('still requires the previous level once a gated level is unlocked', () => {
    const level12 = findLevel(pack, 'level-count-12')!;
    const state = withUnlock(playedUpTo(pack, 10), 'level-count-12');
    // Level 11 has not been played, so level 12 is unlocked by reward but locked by progression.
    expect(levelAccess(pack, state, level12)).toBe('locked');
    const afterPlaying = applySessionOutcome(state, outcomeFor('level-count-11', 11), pack);
    expect(levelAccess(pack, afterPlaying, level12)).toBe('unlocked');
  });

  it('treats replaying an unlock as a no-op', () => {
    const state = withUnlock(playedUpTo(pack, 10), 'level-count-11');
    const replayed = withUnlock(state, 'level-count-11');
    expect(replayed.rewardedUnlocks).toEqual(['level-count-11']);
    expect(hasRewardedUnlock(replayed, 'level-count-11')).toBe(true);
  });

  it('locks a level whose previous level does not exist', () => {
    const orphan: LevelDefinition = {
      id: 'level-orphan',
      gameId: 'game-count',
      order: 3,
      questionIds: [],
    };
    expect(levelAccess(pack, playedUpTo(pack, 1), orphan)).toBe('locked');
  });
});

describe('the level lifecycle is total', () => {
  const pack = packWithLevels(12);

  it('reports a level the child has opened but not finished as in-progress', () => {
    const level2 = pack.levels.find((level) => level.order === 2)!;
    const state = markLevelStarted(playedUpTo(pack, 1), level2.id);
    expect(levelAccess(pack, state, level2)).toBe('in-progress');
    expect(levelIsInProgress(state, level2)).toBe(true);
    expect(inProgressLevelIds(pack, state)).toEqual([level2.id]);
  });

  it('reports a completed level as mastered, whether or not it was ever marked started', () => {
    const level2 = pack.levels.find((level) => level.order === 2)!;
    // `playedUpTo` never marks anything started, so this proves `mastered` comes from the play
    // history and not from the started set.
    expect(levelAccess(pack, playedUpTo(pack, 2), level2)).toBe('mastered');
  });

  it('clears in-progress when the level is completed', () => {
    const level2 = pack.levels.find((level) => level.order === 2)!;
    const started = markLevelStarted(playedUpTo(pack, 1), level2.id);
    const finished = applySessionOutcome(started, outcomeFor(level2.id, 2), pack);
    expect(finished.startedLevelIds).not.toContain(level2.id);
    expect(inProgressLevelIds(pack, finished)).toEqual([]);
    expect(levelAccess(pack, finished, level2)).toBe('mastered');
  });

  it('keeps a started level reachable so a child can resume or replay it', () => {
    const level2 = pack.levels.find((level) => level.order === 2)!;
    expect(isPlayableAccess('in-progress')).toBe(true);
    expect(isPlayableAccess('mastered')).toBe(true);
    expect(levelIsAccessible(pack, markLevelStarted(playedUpTo(pack, 1), level2.id), level2)).toBe(
      true,
    );
    expect(levelIsAccessible(pack, playedUpTo(pack, 2), level2)).toBe(true);
  });

  it('does not let a started id open a level the child cannot reach', () => {
    // Level 12 is gated and its predecessor unplayed. Marking it started must not override either
    // rule, or a screen would offer a level the play route refuses.
    const level12 = pack.levels.find((level) => level.order === 12)!;
    const state = markLevelStarted(playedUpTo(pack, 1), level12.id);
    expect(levelAccess(pack, state, level12)).toBe('gated');
    expect(levelIsAccessible(pack, state, level12)).toBe(false);
  });

  it('reports a new level past the free range as unlocked once its reward is recorded', () => {
    const level12 = pack.levels.find((level) => level.order === 12)!;
    const state = markLevelStarted(withUnlock(playedUpTo(pack, 11), level12.id), level12.id);
    expect(levelAccess(pack, state, level12)).toBe('in-progress');
    expect(levelAccess(pack, withUnlock(playedUpTo(pack, 11), level12.id), level12)).toBe(
      'unlocked',
    );
  });

  it('classifies all six states and nothing else', () => {
    const level2 = pack.levels.find((level) => level.order === 2)!;
    const level12 = pack.levels.find((level) => level.order === 12)!;
    const states = new Set([
      levelAccess(pack, emptyProgression(), level2), // locked
      levelAccess(pack, playedUpTo(pack, 1), level2), // free
      levelAccess(pack, markLevelStarted(playedUpTo(pack, 1), level2.id), level2), // in-progress
      levelAccess(pack, playedUpTo(pack, 2), level2), // mastered
      levelAccess(pack, playedUpTo(pack, 11), level12), // gated
      levelAccess(pack, withUnlock(playedUpTo(pack, 11), level12.id), level12), // unlocked
    ]);
    expect([...states].sort()).toEqual(
      ['free', 'gated', 'in-progress', 'locked', 'mastered', 'unlocked'].sort(),
    );
  });

  it('marks a level started at most once and changes nothing else', () => {
    const level2 = pack.levels.find((level) => level.order === 2)!;
    const once = markLevelStarted(emptyProgression(), level2.id);
    expect(markLevelStarted(once, level2.id)).toBe(once);
    expect(once.totalXp).toBe(0);
    expect(once.games).toEqual({});
  });
});

describe('level counts', () => {
  it('counts only accessible levels as unlocked', () => {
    const pack = packWithLevels(12);
    expect(totalLevelCount(pack, 'game-count')).toBe(12);
    // Free range reached but nothing rewarded yet.
    expect(unlockedLevelCount(pack, playedUpTo(pack, 10), 'game-count')).toBe(10);

    let state = withUnlock(playedUpTo(pack, 10), 'level-count-11');
    state = applySessionOutcome(state, outcomeFor('level-count-11', 11), pack);
    state = withUnlock(state, 'level-count-12');
    state = applySessionOutcome(state, outcomeFor('level-count-12', 12), pack);
    expect(unlockedLevelCount(pack, state, 'game-count')).toBe(12);
  });
});

describe('recommendedLevel', () => {
  const pack = packWithLevels(12);

  it('offers level 1 to a new child', () => {
    const recommendation = recommendedLevel(pack, emptyProgression(), 'game-count');
    expect(recommendation.level?.order).toBe(1);
    expect(recommendation.access).toBe('free');
    expect(recommendation.isComplete).toBe(false);
    expect(recommendation.needsReward).toBe(false);
  });

  it('advances to the first level not yet played, not the next locked one', () => {
    const recommendation = recommendedLevel(pack, playedUpTo(pack, 3), 'game-count');
    expect(recommendation.level?.order).toBe(4);
    expect(recommendation.access).toBe('free');
    expect(recommendation.needsReward).toBe(false);
  });

  it('keeps pointing at a level the child has already finished so replays work', () => {
    const recommendation = recommendedLevel(pack, playedUpTo(pack, 12 - 0), 'game-count');
    expect(recommendation.level?.order).toBe(11);
    expect(recommendation.needsReward).toBe(true);
  });

  it('points at the gated level once the free range is done', () => {
    const recommendation = recommendedLevel(pack, playedUpTo(pack, 10), 'game-count');
    expect(recommendation.level?.order).toBe(11);
    expect(recommendation.access).toBe('gated');
    expect(recommendation.needsReward).toBe(true);
    expect(recommendation.isComplete).toBe(false);
  });

  it('resumes the unlocked level instead of asking for another reward', () => {
    let state = playedUpTo(pack, 10);
    state = withUnlock(state, 'level-count-11');
    const recommendation = recommendedLevel(pack, state, 'game-count');
    expect(recommendation.level?.order).toBe(11);
    expect(recommendation.access).toBe('unlocked');
    expect(recommendation.needsReward).toBe(false);
  });

  it('reports a finished game as complete', () => {
    let state = playedUpTo(pack, 10);
    for (const order of [11, 12]) {
      state = withUnlock(state, `level-count-${order}`);
      state = applySessionOutcome(state, outcomeFor(`level-count-${order}`, order), pack);
    }
    const recommendation = recommendedLevel(pack, state, 'game-count');
    expect(recommendation.isComplete).toBe(true);
    expect(recommendation.needsReward).toBe(false);
    expect(recommendation.level?.order).toBe(12);
    expect(isGameComplete(pack, state, 'game-count')).toBe(true);
  });

  it('is not complete while a later level is still gated', () => {
    expect(isGameComplete(pack, playedUpTo(pack, 10), 'game-count')).toBe(false);
  });

  it('handles a game with no levels', () => {
    const empty: ContentPack = { ...pack, levels: [] };
    const recommendation = recommendedLevel(empty, emptyProgression(), 'game-count');
    expect(recommendation.level).toBeNull();
    expect(recommendation.isComplete).toBe(true);
    expect(isGameComplete(empty, emptyProgression(), 'game-count')).toBe(false);
  });
});

describe('nextPlayableLevel', () => {
  it('is the next unplayed level the child may play', () => {
    const pack = packWithLevels(12);
    expect(nextPlayableLevel(pack, emptyProgression(), 'game-count')?.order).toBe(1);
    expect(nextPlayableLevel(pack, playedUpTo(pack, 5), 'game-count')?.order).toBe(6);
  });

  it('never returns a locked or gated level', () => {
    const pack = packWithLevels(12);
    // Free range exhausted and nothing rewarded: the fallback must not hand back level 1 or 11.
    const state = playedUpTo(pack, 10);
    const target = nextPlayableLevel(pack, state, 'game-count');
    expect(target?.order).toBe(10);
    expect(levelIsAccessible(pack, state, target!)).toBe(true);
  });

  it('returns the unlocked level after a reward', () => {
    const pack = packWithLevels(12);
    const state = withUnlock(playedUpTo(pack, 10), 'level-count-11');
    expect(nextPlayableLevel(pack, state, 'game-count')?.order).toBe(11);
  });

  it('returns null when the game has no levels at all', () => {
    const empty: ContentPack = { ...packWithLevels(3), levels: [] };
    expect(nextPlayableLevel(empty, emptyProgression(), 'game-count')).toBeNull();
  });
});

describe('level play counters', () => {
  it('reads plays per level and treats one play as played', () => {
    const pack = packWithLevels(12);
    const state = playedUpTo(pack, 2);
    expect(levelPlays(state, 'game-count', 'level-count-1')).toBe(1);
    expect(levelHasBeenPlayed(state, 'game-count', 'level-count-1')).toBe(true);
    expect(levelHasBeenPlayed(state, 'game-count', 'level-count-3')).toBe(false);
    expect(levelPlays(state, 'game-count', 'missing')).toBe(0);
  });
});

describe('levelsForGame', () => {
  it('returns a game’s levels ordered by level number', () => {
    const pack = packWithLevels(12);
    const levels = levelsForGame(pack, 'game-count');
    expect(levels.map((level) => level.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(levelsForGame(pack, 'game-pattern')).toEqual([]);
  });
});
