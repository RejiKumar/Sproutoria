import { describe, expect, it } from '@jest/globals';

import type { CharacterDefinition, ContentPack } from '@/data/model/content';
import { resolveCharacterAsset } from '@/character/resolve';

const character: CharacterDefinition = { id: 'sprout-flower', name: 'Flower', emblem: '🌸' };

function pack(): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '1.0.0', packName: 'test', locale: 'en' },
    skills: [],
    worlds: [],
    games: [],
    levels: [],
    questions: [],
    rewards: [],
    characters: [character],
    items: [],
    achievements: [],
    assets: [],
  };
}

describe('resolveCharacterAsset', () => {
  it('returns null when the character declares no asset', () => {
    expect(resolveCharacterAsset({ ...character, assetId: undefined }, pack())).toBeNull();
  });

  it('returns null when the asset id is unknown', () => {
    expect(resolveCharacterAsset({ ...character, assetId: 'missing' }, pack())).toBeNull();
  });

  it('returns null for non-rive asset kinds', () => {
    const p = pack();
    p.assets = [{ id: 'a1', kind: 'image', path: 'a.png' }];
    expect(resolveCharacterAsset({ ...character, assetId: 'a1' }, p)).toBeNull();
  });

  it('returns null when the rive asset path is empty', () => {
    const p = pack();
    p.assets = [{ id: 'a1', kind: 'riv', path: '   ' }];
    expect(resolveCharacterAsset({ ...character, assetId: 'a1' }, p)).toBeNull();
  });

  it('resolves a declared rive asset', () => {
    const p = pack();
    p.assets = [{ id: 'a1', kind: 'riv', path: 'sprout/butterfly.riv' }];
    const asset = resolveCharacterAsset({ ...character, assetId: 'a1' }, p);
    expect(asset?.id).toBe('a1');
    expect(asset?.kind).toBe('riv');
  });
});
