import { describe, expect, it } from '@jest/globals';

import bundled from '@/data/bundled/content-pack.json';
import {
  extendPackLevels,
  difficultyForOrder,
  questionIdsForLevel,
} from '@/data/model/extendLevels';
import { chaptersForGame } from '@/data/model/locations';
import { validateContentPack } from '@/data/model/validate';
import type { ContentPack } from '@/data/model/content';

import { buildPack } from '@/progression/__tests__/fixtures';

function packWithQuestionsPerGame(count: number): ContentPack {
  const pack = buildPack();
  const questions = [];
  for (let i = 1; i <= count; i += 1) {
    questions.push({
      id: `q-count-${i}`,
      gameId: 'game-count',
      order: i,
      kind: 'pick-one' as const,
      prompt: `Question ${i}`,
      options: ['a', 'b'],
    });
  }
  return {
    ...pack,
    levels: [
      {
        id: 'level-count-1',
        gameId: 'game-count',
        order: 1,
        questionIds: questions.slice(0, 5).map((question) => question.id),
      },
    ],
    questions,
  };
}

describe('difficultyForOrder', () => {
  it('ramps gently and caps at the maximum', () => {
    expect(difficultyForOrder(1)).toBe(1);
    expect(difficultyForOrder(3)).toBe(1);
    expect(difficultyForOrder(4)).toBe(2);
    expect(difficultyForOrder(7)).toBe(3);
    expect(difficultyForOrder(11)).toBe(4);
    expect(difficultyForOrder(100)).toBe(5);
    // Monotonic: a later level is never easier than an earlier one.
    for (let order = 2; order <= 100; order += 1) {
      expect(difficultyForOrder(order)).toBeGreaterThanOrEqual(difficultyForOrder(order - 1));
    }
  });
});

describe('questionIdsForLevel', () => {
  it('rotates deterministically so consecutive levels differ', () => {
    const ids = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10'];
    const first = questionIdsForLevel(ids, 1, 5);
    const second = questionIdsForLevel(ids, 2, 5);
    const repeat = questionIdsForLevel(ids, 1, 5);
    expect(first).toEqual(['q1', 'q2', 'q3', 'q4', 'q5']);
    expect(second).toEqual(['q6', 'q7', 'q8', 'q9', 'q10']);
    expect(repeat).toEqual(first);
    expect(second).not.toEqual(first);
  });

  it('wraps around and returns nothing when the game has no questions', () => {
    expect(questionIdsForLevel(['q1', 'q2'], 5, 5)).toHaveLength(5);
    expect(questionIdsForLevel([], 1, 5)).toEqual([]);
  });
});

describe('extendPackLevels', () => {
  it('reaches an arbitrary level count with no encoded maximum', () => {
    const pack = packWithQuestionsPerGame(20);
    const { pack: extended, addedLevelIds } = extendPackLevels(pack, 100, 'game-count');
    const orders = extended.levels
      .filter((level) => level.gameId === 'game-count')
      .map((level) => level.order);
    expect(orders).toHaveLength(100);
    expect(Math.max(...orders)).toBe(100);
    expect(addedLevelIds).toHaveLength(99);
    expect(validateContentPack(extended).ok).toBe(true);
  });

  it('is idempotent: extending twice adds nothing new', () => {
    const pack = packWithQuestionsPerGame(20);
    const once = extendPackLevels(pack, 12, 'game-count');
    const twice = extendPackLevels(once.pack, 12, 'game-count');
    expect(twice.addedLevelIds).toEqual([]);
    expect(twice.pack.levels).toHaveLength(once.pack.levels.length);
  });

  it('never adds or drops a question', () => {
    const pack = packWithQuestionsPerGame(20);
    const before = pack.questions.map((question) => question.id);
    const { pack: extended } = extendPackLevels(pack, 30, 'game-count');
    const after = extended.questions.map((question) => question.id);
    expect(after).toEqual(before);
  });

  it('reuses the game’s existing reward ids for new levels', () => {
    const pack = packWithQuestionsPerGame(20);
    const withRewards: ContentPack = {
      ...pack,
      levels: pack.levels.map((level) => ({ ...level, rewardIds: ['reward-a'] })),
    };
    const { pack: extended } = extendPackLevels(withRewards, 3, 'game-count');
    const added = extended.levels.find((level) => level.order === 3);
    expect(added?.rewardIds).toEqual(['reward-a']);
  });

  it('backfills difficulty on existing levels without changing their content', () => {
    const pack = packWithQuestionsPerGame(20);
    const { pack: extended } = extendPackLevels(pack, 3, 'game-count');
    const first = extended.levels.find((level) => level.order === 1);
    expect(first?.difficulty).toBe(1);
    expect(first?.questionIds).toEqual(pack.levels[0].questionIds);
  });

  it('refuses a non-positive level count and an unknown game', () => {
    const pack = packWithQuestionsPerGame(5);
    expect(() => extendPackLevels(pack, 0)).toThrow(/positive integer/);
    expect(() => extendPackLevels(pack, 2.5)).toThrow(/positive integer/);
    expect(() => extendPackLevels(pack, 5, 'game-nope')).toThrow(/Unknown game id/);
  });

  it('skips games that have no questions rather than producing empty levels', () => {
    const pack = packWithQuestionsPerGame(10);
    const { pack: extended } = extendPackLevels(pack, 5);
    const emptyGameLevels = extended.levels.filter(
      (level) => level.gameId === 'game-pattern' && level.order > 1,
    );
    expect(emptyGameLevels).toHaveLength(0);
  });
});

describe('extending levels keeps authored chapters covering the game', () => {
  function packWithChapters(): ContentPack {
    const pack = packWithQuestionsPerGame(20);
    pack.levels.push({
      id: 'level-count-2',
      gameId: 'game-count',
      order: 2,
      questionIds: pack.levels[0].questionIds,
    });
    pack.chapters = [
      {
        id: 'ch-1',
        gameId: 'game-count',
        order: 1,
        title: 'One',
        fromLevel: 1,
        toLevel: 2,
        isFinale: true,
      },
    ];
    return pack;
  }

  it('appends size-based chapters for levels past the last authored chapter', () => {
    const { pack: extended, addedChapterIds } = extendPackLevels(
      packWithChapters(),
      12,
      'game-count',
    );
    expect(addedChapterIds).toHaveLength(1);
    expect(extended.chapters).toHaveLength(2);
    const appended = extended.chapters?.[1];
    expect(appended).toMatchObject({ fromLevel: 3, toLevel: 12, isFinale: true });
    expect(validateContentPack(extended)).toEqual({ ok: true, errors: [] });
  });

  it('moves an existing finale onto the last appended chapter', () => {
    const { pack: extended } = extendPackLevels(packWithChapters(), 12, 'game-count');
    const finales = (extended.chapters ?? []).filter((chapter) => chapter.isFinale === true);
    expect(finales).toHaveLength(1);
    expect(finales[0]?.toLevel).toBe(12);
  });

  it('adds nothing when the authored chapters already reach the new final order', () => {
    const { pack: extended, addedChapterIds } = extendPackLevels(
      packWithChapters(),
      2,
      'game-count',
    );
    expect(addedChapterIds).toEqual([]);
    expect(extended.chapters).toHaveLength(1);
    expect(extended.chapters?.[0]?.isFinale).toBe(true);
  });

  it('leaves a game that authored no chapters alone', () => {
    const pack = packWithQuestionsPerGame(20);
    delete pack.chapters;
    const { pack: extended, addedChapterIds } = extendPackLevels(pack, 12, 'game-count');
    expect(addedChapterIds).toEqual([]);
    expect(extended.chapters).toBeUndefined();
  });

  it('does not mutate the caller pack', () => {
    const pack = packWithChapters();
    extendPackLevels(pack, 12, 'game-count');
    expect(pack.chapters).toHaveLength(1);
    expect(pack.levels).toHaveLength(2);
  });

  it('extends the bundled pack to 100 levels per game and stays valid', () => {
    const { pack: extended } = extendPackLevels(bundled as ContentPack, 100);
    expect(validateContentPack(extended)).toEqual({ ok: true, errors: [] });
    expect(extended.questions).toHaveLength((bundled as ContentPack).questions.length);
    for (const game of extended.games) {
      const finalOrder = Math.max(
        ...extended.levels.filter((level) => level.gameId === game.id).map((level) => level.order),
      );
      expect(chaptersForGame(extended, game.id).at(-1)?.toLevel).toBe(finalOrder);
    }
  });
});
