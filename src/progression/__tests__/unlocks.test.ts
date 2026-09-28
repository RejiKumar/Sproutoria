import { describe, expect, it } from '@jest/globals';

import { applySessionOutcome } from '@/progression/rules';
import { emptyProgression } from '@/progression/types';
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
