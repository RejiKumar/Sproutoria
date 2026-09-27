import { describe, expect, it } from '@jest/globals';

import { BundledContentProvider } from '@/data/providers/BundledContentProvider';

describe('BundledContentProvider', () => {
  const provider = new BundledContentProvider();

  it('reads the bundled pack synchronously (offline, no fetch)', () => {
    const pack = provider.getContentPack();
    expect(pack.meta.schemaVersion).toBe(1);
    expect(pack.meta.version).toBe('0.4.0');
    expect(pack.meta.locale).toBe('en');
    expect(pack.meta.packName).toBe('wondersprout-seed-v4');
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

  it('carries a world with zones and reward-linked items', () => {
    const pack = provider.getContentPack();
    expect(pack.worlds.length).toBe(1);
    expect(pack.worlds[0].id).toBe('world-wondersprout');
    const items = pack.items.filter((item) => item.worldId === pack.worlds[0].id);
    expect(items.length).toBeGreaterThanOrEqual(8);
    const zones = new Set(items.map((item) => item.zone ?? 'default'));
    expect(zones.size).toBeGreaterThanOrEqual(3);
    const linked = items.filter((item) => item.unlockRewardId !== undefined);
    expect(linked.length).toBeGreaterThan(0);
    const rewardIds = new Set(pack.rewards.map((reward) => reward.id));
    for (const item of linked) {
      expect(item.unlockRewardId).toBeDefined();
      expect(rewardIds.has(item.unlockRewardId as string)).toBe(true);
    }
  });

  it('carries the four progression achievements with stable keys', () => {
    const pack = provider.getContentPack();
    const keys = pack.achievements.map((achievement) => achievement.key);
    expect(keys.sort()).toEqual(['first-play', 'first-reward', 'star-perfect', 'explorer'].sort());
  });

  it('carries every game with five numbered levels and hints', () => {
    const pack = provider.getContentPack();
    const levelsByGame = new Map<string, number>();
    for (const level of pack.levels) {
      levelsByGame.set(level.gameId, (levelsByGame.get(level.gameId) ?? 0) + 1);
    }
    expect(levelsByGame.size).toBe(pack.games.length);
    for (const game of pack.games) {
      expect(levelsByGame.get(game.id)).toBe(5);
    }
    const withHint = pack.questions.filter((question) => question.hint !== undefined);
    expect(withHint.length).toBeGreaterThan(0);
    for (const question of withHint) {
      expect(question.hint!.trim().length).toBeGreaterThan(0);
    }
  });

  it('reports the snapshot version', () => {
    expect(provider.version).toBe('0.4.0');
  });
});
