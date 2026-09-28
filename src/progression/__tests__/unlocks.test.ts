import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import { applySessionOutcome, markRewardUnlock } from '@/progression/rules';
import { emptyProgression } from '@/progression/types';
import { levelAccess } from '@/progression/levelGate';
import { levelIsUnlocked, totalLevelCount, unlockedLevelCount } from '@/progression/unlocks';

import { buildPack } from './fixtures';

describe('levelIsUnlocked', () => {
  const pack = buildPack();
  const empty = emptyProgression();

  it('unlocks the first level of a game by default', () => {
    const countLevel1 = pack.levels.find((level) => level.id === 'count-level-1');
    expect(countLevel1).toBeDefined();
    expect(levelIsUnlocked(pack, empty, countLevel1!)).toBe(true);
  });

  it('locks a later level until its predecessor is completed', () => {
    const countLevel2 = pack.levels.find((level) => level.id === 'count-level-2');
    expect(levelIsUnlocked(pack, empty, countLevel2!)).toBe(false);

    const played = applySessionOutcome(
      empty,
      {
        gameId: 'game-count',
        levelId: 'count-level-1',
        levelOrder: 1,
        score: 100,
        accuracy: 1,
        correct: 1,
        total: 1,
        rewardedIds: [],
        completedAt: 1,
        sessionId: 'session-test',
      },
      pack,
    );
    expect(levelIsUnlocked(pack, played, countLevel2!)).toBe(true);
  });
});

describe('unlockedLevelCount / totalLevelCount', () => {
  const pack = buildPack();

  it('counts unlocked vs total levels per game', () => {
    expect(unlockedLevelCount(pack, emptyProgression(), 'game-count')).toBe(1);
    expect(totalLevelCount(pack, 'game-count')).toBe(2);
    const played = applySessionOutcome(
      emptyProgression(),
      {
        gameId: 'game-count',
        levelId: 'count-level-1',
        levelOrder: 1,
        score: 100,
        accuracy: 1,
        correct: 1,
        total: 1,
        rewardedIds: [],
        completedAt: 1,
        sessionId: 'session-test',
      },
      pack,
    );
    expect(unlockedLevelCount(pack, played, 'game-count')).toBe(2);
  });
});

describe('markRewardUnlock is the one place a reward gate opens', () => {
  const pack: ContentPack = {
    ...buildPack(),
    levels: Array.from({ length: 12 }, (_unused, index) => ({
      id: `level-count-${index + 1}`,
      gameId: 'game-count',
      order: index + 1,
      questionIds: [],
    })),
  };
  const level12 = pack.levels.find((level) => level.order === 12)!;

  /**
   * Levels 1..10 played from the free range, then 11 played after its parent unlock. Level 12 is
   * left gated, so the test can show that the unlock is what opens it.
   */
  function playedToEleven() {
    let state = emptyProgression();
    for (let order = 1; order <= 11; order += 1) {
      if (order > 10) {
        // A parent unlocks each reward level before the child can play it.
        state = markRewardUnlock(state, `level-count-${order}`);
      }
      state = applySessionOutcome(
        state,
        {
          gameId: 'game-count',
          levelId: `level-count-${order}`,
          levelOrder: order,
          score: 100,
          accuracy: 1,
          correct: 1,
          total: 1,
          rewardedIds: [],
          completedAt: order,
          sessionId: `session-${order}`,
        },
        pack,
      );
    }
    return state;
  }

  it('leaves a reward level gated until the unlock is recorded', () => {
    const before = playedToEleven();
    expect(levelAccess(pack, before, level12)).toBe('gated');
    const after = markRewardUnlock(before, level12.id);
    expect(levelAccess(pack, after, level12)).toBe('unlocked');
  });

  it('records the unlock once and changes nothing else', () => {
    const before = playedToEleven();
    const once = markRewardUnlock(before, level12.id);
    expect(markRewardUnlock(once, level12.id)).toBe(once);
    expect(once.rewardedUnlocks).toEqual([...before.rewardedUnlocks, level12.id]);
    expect(once.collectedRewardIds).toEqual(before.collectedRewardIds);
    expect(once.games).toBe(before.games);
    expect(once.totalStars).toBe(before.totalStars);
    expect(once.totalXp).toBe(before.totalXp);
  });

  it('does not open a level whose predecessor is still unplayed', () => {
    // The unlock is recorded, but reachability is a separate rule: a stale or forged unlock id
    // must not let a child skip the levels in front of it.
    const fresh = markRewardUnlock(emptyProgression(), level12.id);
    expect(levelAccess(pack, fresh, level12)).toBe('locked');
  });

  it('lets the world and the play route agree on the same unlock', () => {
    const before = playedToEleven();
    expect(levelIsUnlocked(pack, before, level12)).toBe(false);
    expect(unlockedLevelCount(pack, before, 'game-count')).toBe(11);
    const unlocked = markRewardUnlock(before, level12.id);
    expect(levelIsUnlocked(pack, unlocked, level12)).toBe(true);
    expect(unlockedLevelCount(pack, unlocked, 'game-count')).toBe(12);
  });
});
