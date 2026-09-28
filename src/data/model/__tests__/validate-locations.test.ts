import { describe, expect, it } from '@jest/globals';

import bundled from '@/data/bundled/content-pack.json';
import type { ContentPack } from '@/data/model/content';
import { validateContentPack, type ContentPackError } from '@/data/model/validate';

function basePack(): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '0.0.0', packName: 'test', locale: 'en' },
    skills: [],
    worlds: [],
    games: [],
    levels: [],
    questions: [],
    rewards: [],
    characters: [],
    items: [],
    achievements: [],
    assets: [],
  };
}

/** A pack with one skill, one game, and one level, ready to hang locations and chapters off. */
function populatedPack(): ContentPack {
  const pack = basePack();
  pack.skills = [{ id: 'skill-numeracy', key: 'numeracy', name: 'Numeracy' }];
  pack.games = [
    { id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: ['skill-numeracy'] },
  ];
  pack.levels = [
    { id: 'level-1', gameId: 'game-1', order: 1, questionIds: [] },
    { id: 'level-2', gameId: 'game-1', order: 2, questionIds: [] },
  ];
  return pack;
}

function errorsFor(pack: unknown): ContentPackError[] {
  const result = validateContentPack(pack);
  return result.ok ? [] : result.errors;
}

function pathsFor(pack: unknown): string[] {
  return errorsFor(pack).map((error) => error.path);
}

describe('optional collections are backward compatible', () => {
  it('accepts the bundled pack as shipped', () => {
    expect(validateContentPack(bundled)).toEqual({ ok: true, errors: [] });
  });

  it('accepts a pack that predates locations and chapters', () => {
    expect(validateContentPack(basePack())).toEqual({ ok: true, errors: [] });
    expect(validateContentPack(populatedPack())).toEqual({ ok: true, errors: [] });
  });

  it('accepts a pack that declares the collections as empty', () => {
    const pack = basePack();
    pack.locations = [];
    pack.chapters = [];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('does not require a new field for a pack to be valid', () => {
    // The absence of a field is not a validation failure; only a present-and-wrong value is.
    expect(pathsFor(basePack())).toEqual([]);
  });
});

describe('location validation', () => {
  it('accepts a well-formed location bound to a real skill', () => {
    const pack = populatedPack();
    pack.locations = [
      {
        id: 'location-number-village',
        name: 'Number Village',
        skillId: 'skill-numeracy',
        emblem: '🏘️',
        order: 1,
      },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects a location that references an unknown skill', () => {
    const pack = populatedPack();
    pack.locations = [{ id: 'loc-1', name: 'Nowhere', skillId: 'skill-nope' }];
    expect(pathsFor(pack)).toContain('locations.loc-1.skillId');
  });

  it('rejects a location with no skill at all', () => {
    const pack = populatedPack();
    pack.locations = [{ id: 'loc-1', name: 'Nowhere' } as never];
    expect(pathsFor(pack)).toContain('locations.loc-1.skillId');
  });

  it('rejects two locations claiming the same skill', () => {
    const pack = populatedPack();
    pack.locations = [
      { id: 'loc-1', name: 'First', skillId: 'skill-numeracy' },
      { id: 'loc-2', name: 'Second', skillId: 'skill-numeracy' },
    ];
    expect(pathsFor(pack)).toContain('locations.loc-2.skillId');
  });

  it('reports a duplicate id inside the collection once', () => {
    const pack = populatedPack();
    pack.locations = [
      { id: 'loc-1', name: 'First', skillId: 'skill-numeracy' },
      { id: 'loc-1', name: 'Again', skillId: 'skill-numeracy' },
    ];
    const paths = pathsFor(pack);
    expect(paths).toContain('locations.loc-1');
    // The duplicate id and the duplicate skill are the same clash, so each is reported once.
    expect(paths.filter((path) => path === 'locations.loc-1')).toHaveLength(1);
  });

  it('rejects a location that collides with an id in another section', () => {
    const pack = populatedPack();
    pack.locations = [{ id: 'game-1', name: 'Clash', skillId: 'skill-numeracy' }];
    expect(pathsFor(pack)).toContain('locations.game-1');
  });

  it('rejects a location with an empty name', () => {
    const pack = populatedPack();
    pack.locations = [{ id: 'loc-1', name: '', skillId: 'skill-numeracy' }];
    expect(pathsFor(pack)).toContain('locations.loc-1.name');
  });

  it('rejects a negative or fractional location order', () => {
    const pack = populatedPack();
    pack.locations = [{ id: 'loc-1', name: 'A', skillId: 'skill-numeracy', order: -1 }];
    expect(pathsFor(pack)).toContain('locations.loc-1.order');
    const other = populatedPack();
    other.locations = [{ id: 'loc-1', name: 'A', skillId: 'skill-numeracy', order: 1.5 }];
    expect(pathsFor(other)).toContain('locations.loc-1.order');
  });

  it('rejects a location referencing an unknown asset', () => {
    const pack = populatedPack();
    pack.locations = [{ id: 'loc-1', name: 'A', skillId: 'skill-numeracy', assetId: 'asset-nope' }];
    expect(pathsFor(pack)).toContain('locations.loc-1.assetId');
  });

  it('rejects a malformed locations collection rather than ignoring it', () => {
    const pack = populatedPack();
    pack.locations = 'not-an-array' as never;
    expect(pathsFor(pack)).toContain('locations');
    const objecty = populatedPack();
    objecty.locations = { id: 'loc-1' } as never;
    expect(pathsFor(objecty)).toContain('locations');
    const noIds = populatedPack();
    noIds.locations = [{ name: 'No id' }] as never;
    expect(pathsFor(noIds)).toContain('locations');
  });
});

describe('chapter validation', () => {
  it('accepts a well-formed chapter for a real game', () => {
    const pack = populatedPack();
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'First', fromLevel: 1, toLevel: 2 },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('splits a game into chapters that together cover every level', () => {
    const pack = populatedPack();
    pack.levels.push({ id: 'level-3', gameId: 'game-1', order: 3, questionIds: [] });
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'One', fromLevel: 1, toLevel: 2 },
      {
        id: 'ch-2',
        gameId: 'game-1',
        order: 2,
        title: 'Two',
        fromLevel: 3,
        toLevel: 3,
        isFinale: true,
      },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects a chapter for an unknown game', () => {
    const pack = populatedPack();
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-nope', order: 1, title: 'First', fromLevel: 1, toLevel: 2 },
    ];
    expect(pathsFor(pack)).toContain('chapters.ch-1.gameId');
  });

  it('rejects an empty or descending chapter range', () => {
    const descending = populatedPack();
    descending.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'Bad', fromLevel: 5, toLevel: 2 },
    ];
    const descendingErrors = errorsFor(descending);
    expect(descendingErrors.map((error) => error.path)).toContain('chapters.ch-1');
    expect(descendingErrors.some((error) => error.message.includes('range is empty'))).toBe(true);
  });

  it('accepts a single-level range as a valid, if small, chapter', () => {
    const pack = populatedPack();
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'One', fromLevel: 1, toLevel: 1 },
      {
        id: 'ch-2',
        gameId: 'game-1',
        order: 2,
        title: 'Two',
        fromLevel: 2,
        toLevel: 2,
        isFinale: true,
      },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects a chapter range that contains no level of its game', () => {
    // `populatedPack` has level orders 1 and 2, so 5-9 can never be entered.
    const pack = populatedPack();
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'Ghost', fromLevel: 5, toLevel: 9 },
    ];
    expect(pathsFor(pack)).toContain('chapters.ch-1');
  });

  it('rejects two chapters whose ranges overlap in one game', () => {
    // Membership is an order range, so an overlap would put one level in two chapters and make
    // `chapterForLevel` depend on declaration order.
    const pack = populatedPack();
    pack.levels.push({ id: 'level-3', gameId: 'game-1', order: 3, questionIds: [] });
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'A', fromLevel: 1, toLevel: 2 },
      { id: 'ch-2', gameId: 'game-1', order: 2, title: 'B', fromLevel: 2, toLevel: 3 },
    ];
    const paths = pathsFor(pack);
    expect(paths).toContain('chapters.ch-2');
    expect(errorsFor(pack).some((error) => error.message.includes('overlaps chapter ch-1'))).toBe(
      true,
    );
  });

  it('allows adjacent, non-overlapping chapters in one game', () => {
    const pack = populatedPack();
    pack.levels.push({ id: 'level-3', gameId: 'game-1', order: 3, questionIds: [] });
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'A', fromLevel: 1, toLevel: 2 },
      {
        id: 'ch-2',
        gameId: 'game-1',
        order: 2,
        title: 'B',
        fromLevel: 3,
        toLevel: 3,
        isFinale: true,
      },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('allows the same range in two different games', () => {
    const pack = populatedPack();
    pack.games.push({
      id: 'game-2',
      kind: 'pattern-builder',
      name: 'Patterns',
      skillIds: ['skill-numeracy'],
    });
    pack.levels.push({ id: 'level-2b', gameId: 'game-2', order: 1, questionIds: [] });
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'A', fromLevel: 1, toLevel: 2 },
      { id: 'ch-2', gameId: 'game-2', order: 1, title: 'B', fromLevel: 1, toLevel: 1 },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects authored chapters that leave a level of the game uncovered', () => {
    // `chaptersForGame` prefers authored chapters, so a level outside every range would be
    // invisible in the adventure path: finished, with no chapter to advance to.
    const pack = populatedPack();
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'Only the first', fromLevel: 1, toLevel: 1 },
    ];
    const errors = errorsFor(pack);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.message).toContain('outside every authored chapter');
  });

  it('exempts a game that authors no chapters from the coverage rule', () => {
    // No authored chapters means the reader falls back to size-based grouping, which always covers
    // every level, so this is a supported pack.
    const pack = populatedPack();
    pack.locations = [{ id: 'loc-1', name: 'Village', skillId: 'skill-numeracy' }];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects a non-integer or non-positive chapter bound', () => {
    for (const bounds of [
      { fromLevel: 0, toLevel: 5 },
      { fromLevel: 1.5, toLevel: 5 },
      { fromLevel: 1, toLevel: 'x' as unknown as number },
    ]) {
      const pack = populatedPack();
      pack.chapters = [{ id: 'ch-1', gameId: 'game-1', order: 1, title: 'Bad', ...bounds }];
      expect(pathsFor(pack)).toContain('chapters.ch-1');
    }
  });

  it('rejects two chapters at the same order in one game', () => {
    const pack = populatedPack();
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'A', fromLevel: 1, toLevel: 1 },
      { id: 'ch-2', gameId: 'game-1', order: 1, title: 'B', fromLevel: 2, toLevel: 2 },
    ];
    expect(pathsFor(pack)).toContain('chapters.ch-2.order');
  });

  it('allows the same chapter order in two different games', () => {
    const pack = populatedPack();
    pack.games.push({
      id: 'game-2',
      kind: 'pattern-builder',
      name: 'Patterns',
      skillIds: ['skill-numeracy'],
    });
    pack.levels.push({ id: 'level-2b', gameId: 'game-2', order: 1, questionIds: [] });
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: 'A', fromLevel: 1, toLevel: 2 },
      { id: 'ch-2', gameId: 'game-2', order: 1, title: 'B', fromLevel: 1, toLevel: 1 },
    ];
    expect(validateContentPack(pack)).toEqual({ ok: true, errors: [] });
  });

  it('rejects two finale chapters in one game', () => {
    const pack = populatedPack();
    pack.chapters = [
      {
        id: 'ch-1',
        gameId: 'game-1',
        order: 1,
        title: 'A',
        fromLevel: 1,
        toLevel: 1,
        isFinale: true,
      },
      {
        id: 'ch-2',
        gameId: 'game-1',
        order: 2,
        title: 'B',
        fromLevel: 2,
        toLevel: 2,
        isFinale: true,
      },
    ];
    expect(pathsFor(pack)).toContain('chapters.ch-2.isFinale');
  });

  it('rejects a chapter with an empty title', () => {
    const pack = populatedPack();
    pack.chapters = [
      { id: 'ch-1', gameId: 'game-1', order: 1, title: '', fromLevel: 1, toLevel: 2 },
    ];
    expect(pathsFor(pack)).toContain('chapters.ch-1.title');
  });

  it('rejects a malformed chapters collection rather than ignoring it', () => {
    const pack = populatedPack();
    pack.chapters = 42 as never;
    expect(pathsFor(pack)).toContain('chapters');
  });
});

describe('bundled pack integrity', () => {
  it('declares a version that records the new collections', () => {
    expect(bundled.meta.version).not.toBe('0.4.0');
  });

  it('binds every location to a skill the pack declares', () => {
    const skillIds = new Set(bundled.skills.map((skill) => skill.id));
    for (const location of bundled.locations ?? []) {
      expect(skillIds.has(location.skillId)).toBe(true);
    }
  });

  it('binds every chapter to a game the pack declares', () => {
    const gameIds = new Set(bundled.games.map((game) => game.id));
    for (const chapter of bundled.chapters ?? []) {
      expect(gameIds.has(chapter.gameId)).toBe(true);
    }
  });

  it('keeps all 101 question ids', () => {
    expect(bundled.questions).toHaveLength(101);
  });

  it('resolves every question id referenced by a level', () => {
    const questionIds = new Set(bundled.questions.map((question) => question.id));
    for (const level of bundled.levels) {
      for (const questionId of level.questionIds) {
        expect(questionIds.has(questionId)).toBe(true);
      }
    }
  });
});
