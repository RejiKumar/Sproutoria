import { describe, expect, it } from '@jest/globals';

import bundled from '@/data/bundled/content-pack.json';
import {
  DEFAULT_CHAPTER_SIZE,
  allLocations,
  authoredChaptersForGame,
  chapterForLevel,
  chaptersForGame,
  declaredSkillKeys,
  gamesForLocation,
  gamesWithLocations,
  hasAuthoredChapters,
  hasLocations,
  locationById,
  locationForGame,
  locationForSkill,
  locationForSkillKey,
  primarySkillKeyOf,
  skillKeyOf,
  type ContentPack,
  type DerivedChapter,
} from '@/data/model';

const pack = bundled as unknown as ContentPack;

const CANONICAL: [string, string, string][] = [
  ['location-number-village', 'Number Village', 'numeracy'],
  ['location-story-forest', 'Story Forest', 'reading'],
  ['location-discovery-lab', 'Discovery Lab', 'science'],
  ['location-puzzle-peaks', 'Puzzle Peaks', 'logic'],
  ['location-creation-garden', 'Creation Garden', 'creativity'],
];

function clone(): ContentPack {
  return JSON.parse(JSON.stringify(pack)) as ContentPack;
}

describe('bundled pack: the five canonical locations', () => {
  it('declares exactly the five canonical places', () => {
    const locations = allLocations(pack);
    expect(locations).toHaveLength(5);
    expect(locations.map((location) => location.id).sort()).toEqual(
      CANONICAL.map(([id]) => id).sort(),
    );
  });

  it.each(CANONICAL)('maps %s to the %s place for %s', (id, name, key) => {
    const location = locationById(pack, id);
    expect(location).toBeDefined();
    expect(location!.name).toBe(name);
    expect(skillKeyOf(pack, location!.skillId)).toBe(key);
  });

  it('binds each place to a skill, not to a game', () => {
    for (const location of allLocations(pack)) {
      expect(location.skillId).toMatch(/^skill-/);
      expect(skillKeyOf(pack, location.skillId)).toBeDefined();
    }
  });

  it('orders places deterministically', () => {
    const first = allLocations(pack).map((location) => location.id);
    const second = allLocations(pack).map((location) => location.id);
    expect(first).toEqual(second);
    expect(first).toEqual([
      'location-number-village',
      'location-story-forest',
      'location-discovery-lab',
      'location-puzzle-peaks',
      'location-creation-garden',
    ]);
  });

  it('reports that the pack declares locations', () => {
    expect(hasLocations(pack)).toBe(true);
  });

  it('declares every canonical skill key', () => {
    expect(declaredSkillKeys(pack)).toEqual([
      'numeracy',
      'reading',
      'logic',
      'science',
      'creativity',
    ]);
  });
});

describe('skill-to-location mapping', () => {
  it('resolves a game to the place for its primary skill', () => {
    // The mapping is by skill identity, so a game that practises numeracy develops Number Village
    // whatever the game happens to be called.
    expect(locationForGame(pack, 'game-monster-count')?.id).toBe('location-number-village');
    expect(locationForGame(pack, 'game-word-adventure')?.id).toBe('location-story-forest');
    expect(locationForGame(pack, 'game-science-lab')?.id).toBe('location-discovery-lab');
  });

  it('resolves a multi-skill game by its first declared skill, not by array order of places', () => {
    // Pattern Builder declares logic then creativity. It must resolve to Puzzle Peaks, and the answer
    // must not depend on how the locations array happens to be ordered.
    expect(primarySkillKeyOf(pack, 'game-pattern-builder')).toBe('logic');
    expect(locationForGame(pack, 'game-pattern-builder')?.id).toBe('location-puzzle-peaks');
  });

  it('is independent of location array order', () => {
    const shuffled = clone();
    shuffled.locations = [...shuffled.locations!].reverse();
    for (const game of shuffled.games) {
      expect(locationForGame(shuffled, game.id)?.id).toBe(locationForGame(pack, game.id)?.id);
    }
  });

  it('resolves a location from a skill key and from a skill id', () => {
    expect(locationForSkillKey(pack, 'creativity')?.id).toBe('location-creation-garden');
    expect(locationForSkill(pack, 'skill-creativity')?.id).toBe('location-creation-garden');
  });

  it('lists the games that develop a place', () => {
    expect(gamesForLocation(pack, 'location-puzzle-peaks').sort()).toEqual([
      'game-memory-garden',
      'game-pattern-builder',
    ]);
  });

  it('gives every bundled game a location', () => {
    for (const entry of gamesWithLocations(pack)) {
      expect(entry.locationId).not.toBeNull();
    }
  });

  it('has no location for an unknown game or skill', () => {
    expect(locationForGame(pack, 'game-nope')).toBeUndefined();
    expect(locationForSkill(pack, 'skill-nope')).toBeUndefined();
    expect(gamesForLocation(pack, 'location-nope')).toEqual([]);
  });
});

describe('chapter derivation', () => {
  it('derives three chapters for a twenty-level game', () => {
    const chapters = chaptersForGame(pack, 'game-monster-count');
    expect(chapters).toHaveLength(3);
    expect(chapters[0]).toMatchObject({ order: 1, fromLevel: 1, toLevel: 10, authored: true });
    expect(chapters[1]).toMatchObject({ order: 2, fromLevel: 11, toLevel: 12 });
    expect(chapters[2]).toMatchObject({ order: 3, fromLevel: 13, toLevel: 20, isFinale: true });
  });

  it('gives every chapter exactly its own levels, with no overlap', () => {
    for (const game of pack.games) {
      const chapters = chaptersForGame(pack, game.id);
      const orders = chapters.flatMap((chapter) => chapter.levels.map((level) => level.order));
      expect(new Set(orders).size).toBe(orders.length);
      expect(orders.sort((a, b) => a - b)).toEqual(
        Array.from({ length: 20 }, (_, index) => index + 1),
      );
    }
  });

  it('marks exactly one finale per game, and it is the last chapter', () => {
    for (const game of pack.games) {
      const chapters = chaptersForGame(pack, game.id);
      const finales = chapters.filter((chapter) => chapter.isFinale);
      expect(finales).toHaveLength(1);
      expect(finales[0]!.order).toBe(Math.max(...chapters.map((c) => c.order)));
    }
  });

  it('finds the chapter containing a level order', () => {
    expect(chapterForLevel(pack, 'game-monster-count', 1)?.order).toBe(1);
    expect(chapterForLevel(pack, 'game-monster-count', 10)?.order).toBe(1);
    expect(chapterForLevel(pack, 'game-monster-count', 11)?.order).toBe(2);
    expect(chapterForLevel(pack, 'game-monster-count', 12)?.order).toBe(2);
    expect(chapterForLevel(pack, 'game-monster-count', 20)?.order).toBe(3);
  });

  it('has no chapter for an order outside the game', () => {
    expect(chapterForLevel(pack, 'game-monster-count', 99)).toBeUndefined();
  });

  it('groups a hundred levels into ten bounded chapters, not a hundred entries', () => {
    const big = clone();
    const template = big.levels.find((level) => level.gameId === 'game-monster-count')!;
    big.levels = big.levels.filter((level) => level.gameId !== 'game-monster-count');
    big.levels.push(
      ...Array.from({ length: 100 }, (_, index) => ({
        ...template,
        id: `level-big-${index + 1}`,
        order: index + 1,
        questionIds: [],
      })),
    );
    big.chapters = big.chapters?.filter((chapter) => chapter.gameId !== 'game-monster-count');
    const chapters = chaptersForGame(big, 'game-monster-count');
    expect(chapters).toHaveLength(10);
    expect(chapters.every((chapter) => chapter.levels.length === 10)).toBe(true);
    expect(chapters[9]!.isFinale).toBe(true);
    expect(chaptersForGame(big, 'game-monster-count').length).toBeLessThan(100);
  });

  it('falls back to size-based grouping when a game declares no chapters', () => {
    const derived = clone();
    derived.chapters = undefined;
    expect(hasAuthoredChapters(derived)).toBe(false);
    const chapters = chaptersForGame(derived, 'game-monster-count');
    expect(chapters).toHaveLength(2);
    expect(chapters[0]!.authored).toBe(false);
    expect(chapters[0]!.levels).toHaveLength(DEFAULT_CHAPTER_SIZE);
    expect(chapters[1]!.levels).toHaveLength(10);
    expect(chapters[1]!.isFinale).toBe(true);
  });

  it('has no chapters for a game with no levels', () => {
    const empty = clone();
    empty.levels = [];
    expect(chaptersForGame(empty, 'game-monster-count')).toEqual([]);
  });

  it('ignores chapters authored for another game', () => {
    expect(authoredChaptersForGame(pack, 'game-nope')).toEqual([]);
  });

  it('returns chapters in a stable order across calls', () => {
    const first = chaptersForGame(pack, 'game-monster-count').map((c) => c.id);
    const second = chaptersForGame(pack, 'game-monster-count').map((c) => c.id);
    expect(first).toEqual(second);
  });

  it('breaks a chapter order tie on id so the listing is still total', () => {
    const tied = clone();
    tied.chapters = [
      {
        id: 'zzz-first',
        gameId: 'game-monster-count',
        order: 1,
        title: 'B',
        fromLevel: 1,
        toLevel: 6,
      },
      {
        id: 'aaa-second',
        gameId: 'game-monster-count',
        order: 1,
        title: 'A',
        fromLevel: 7,
        toLevel: 12,
      },
    ];
    const chapters = chaptersForGame(tied, 'game-monster-count') as DerivedChapter[];
    expect(chapters.map((c) => c.id)).toEqual(['aaa-second', 'zzz-first']);
  });
});
