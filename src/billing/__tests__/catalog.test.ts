import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';

import { isPremiumGame, premiumItems } from '@/billing/catalog';

function makePack(overrides: Partial<ContentPack> = {}): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '0.0.0', packName: 'p', locale: 'en' },
    skills: [],
    worlds: [],
    games: [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }],
    levels: [],
    questions: [],
    rewards: [],
    characters: [{ id: 'char-1', name: 'Sproot', emblem: '🌱' }],
    items: [],
    achievements: [],
    assets: [],
    ...overrides,
  };
}

describe('premiumItems', () => {
  it('lists premium games and characters in pack order', () => {
    const pack = makePack({
      games: [
        { id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [], premium: true },
        { id: 'game-2', kind: 'pattern-builder', name: 'Patterns', skillIds: [] },
      ],
      characters: [
        { id: 'char-1', name: 'Sproot', emblem: '🌱' },
        { id: 'char-2', name: 'Glimmer', emblem: '✨', premium: true },
      ],
    });
    expect(premiumItems(pack)).toEqual([
      { id: 'game-1', kind: 'game', name: 'Counting' },
      { id: 'char-2', kind: 'character', name: 'Glimmer' },
    ]);
  });

  it('returns an empty list for premium-free packs', () => {
    expect(premiumItems(makePack())).toEqual([]);
    const pack = makePack({
      games: [
        { id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [], premium: false },
      ],
    });
    expect(premiumItems(pack)).toEqual([]);
  });
});

describe('isPremiumGame', () => {
  it('is true only for games with the premium flag', () => {
    const pack = makePack({
      games: [
        { id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [], premium: true },
      ],
    });
    expect(isPremiumGame(pack, 'game-1')).toBe(true);
    expect(isPremiumGame(makePack(), 'game-1')).toBe(false);
    expect(isPremiumGame(pack, 'missing')).toBe(false);
  });
});
