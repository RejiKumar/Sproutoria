import type { ContentPack, GameDefinition } from '@/data/model/content';

export function buildPack(): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '0.0.0', packName: 'test', locale: 'en' },
    skills: [
      { id: 'skill-numeracy', key: 'numeracy', name: 'Numeracy' },
      { id: 'skill-logic', key: 'logic', name: 'Logic' },
    ],
    worlds: [],
    games: [
      { id: 'game-count', kind: 'monster-count', name: 'Counting', skillIds: ['skill-numeracy'] },
      { id: 'game-pattern', kind: 'pattern-builder', name: 'Patterns', skillIds: ['skill-logic'] },
    ],
    levels: [
      { id: 'count-level-1', gameId: 'game-count', order: 1, questionIds: [] },
      { id: 'count-level-2', gameId: 'game-count', order: 2, questionIds: [] },
      { id: 'pattern-level-1', gameId: 'game-pattern', order: 1, questionIds: [] },
    ],
    questions: [],
    rewards: [
      { id: 'reward-a', kind: 'badge', name: 'Buddy' },
      { id: 'reward-b', kind: 'collectible', name: 'Coin' },
    ],
    characters: [],
    items: [],
    achievements: [
      { id: 'ach-first', key: 'first-play', name: 'Bright Start' },
      { id: 'ach-reward', key: 'first-reward', name: 'Treasure Finder' },
      { id: 'ach-star', key: 'star-perfect', name: 'Star Perfectionist' },
      { id: 'ach-explorer', key: 'explorer', name: 'Explorer' },
      { id: 'ach-unknown', key: 'no-such-rule', name: 'Unknown' },
    ],
    assets: [],
  };
}

export function gameByName(pack: ContentPack, name: string): GameDefinition {
  const game = pack.games.find((entry) => entry.name === name);
  if (!game) {
    throw new Error(`missing game ${name}`);
  }
  return game;
}
