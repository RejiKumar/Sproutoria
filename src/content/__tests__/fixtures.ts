import type { ContentPack } from '@/data/model/content';

export function makePack(overrides: Partial<ContentPack> = {}): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '0.3.0', packName: 'test-pack', locale: 'en' },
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
    ...overrides,
  };
}
