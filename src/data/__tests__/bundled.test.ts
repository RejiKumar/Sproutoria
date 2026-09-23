import { describe, expect, it } from '@jest/globals';

import { BundledContentProvider } from '@/data/providers/BundledContentProvider';

describe('BundledContentProvider', () => {
  const provider = new BundledContentProvider();

  it('reads the bundled pack synchronously (offline, no fetch)', () => {
    const pack = provider.getContentPack();
    expect(pack.meta.schemaVersion).toBe(1);
    expect(pack.meta.version).toBe('0.1.0');
    expect(pack.meta.locale).toBe('en');
    expect(pack.meta.packName).toBe('wondersprout-seed-v1');
    expect(Array.isArray(pack.skills)).toBe(true);
    expect(pack.skills.length).toBeGreaterThan(0);
    expect(Array.isArray(pack.games)).toBe(true);
  });

  it('carries the five seed games mapped to their skills', () => {
    const pack = provider.getContentPack();
    const byGame = new Map(pack.games.map((game) => [game.kind, game]));
    expect(byGame.get('monster-count')?.skillIds).toEqual(['skill-numeracy']);
    expect(byGame.get('pattern-builder')?.skillIds).toEqual(['skill-logic', 'skill-creativity']);
    expect(byGame.get('memory-garden')?.skillIds).toEqual(['skill-logic']);
    expect(byGame.get('word-adventure')?.skillIds).toEqual(['skill-reading']);
    expect(byGame.get('science-lab')?.skillIds).toEqual(['skill-science']);
  });

  it('validates the bundled pack as a well-formed content pack', () => {
    expect(provider.validate()).toEqual({ ok: true, errors: [] });
    expect(provider.schemaVersion).toBe(1);
  });

  it('reports the snapshot version', () => {
    expect(provider.version).toBe('0.1.0');
  });
});
