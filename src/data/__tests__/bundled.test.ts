import { describe, expect, it } from '@jest/globals';

import { BundledContentProvider } from '@/data/providers/BundledContentProvider';
import type { LevelDefinition } from '@/data/model/content';
import bundled from '@/data/bundled/content-pack.json';
import { FREE_LEVEL_LIMIT } from '@/progression/levelGate';

/** Levels shipped per game in the bundled pack. Reachable range must include the gated levels. */
const BUNDLED_LEVELS_PER_GAME = 20;
const BUNDLED_VERSION = (bundled as { meta: { version: string } }).meta.version;

describe('BundledContentProvider', () => {
  const provider = new BundledContentProvider();

  it('reads the bundled pack synchronously (offline, no fetch)', () => {
    const pack = provider.getContentPack();
    expect(pack.meta.schemaVersion).toBe(1);
    expect(pack.meta.version).toBe(BUNDLED_VERSION);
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

  it('carries every game with twenty numbered levels, difficulty, and hints', () => {
    const pack = provider.getContentPack();
    const levelsByGame = new Map<string, LevelDefinition[]>();
    for (const level of pack.levels) {
      const existing = levelsByGame.get(level.gameId) ?? [];
      existing.push(level);
      levelsByGame.set(level.gameId, existing);
    }
    expect(levelsByGame.size).toBe(pack.games.length);
    for (const game of pack.games) {
      const levels = levelsByGame.get(game.id) ?? [];
      // Twenty levels per game, each with its own questions, well past FREE_LEVEL_LIMIT.
      expect(levels).toHaveLength(BUNDLED_LEVELS_PER_GAME);
      expect(levels.map((level) => level.order)).toEqual(
        Array.from({ length: BUNDLED_LEVELS_PER_GAME }, (_, index) => index + 1),
      );
      for (const level of levels) {
        expect(level.difficulty).toBeGreaterThanOrEqual(1);
        expect(level.questionIds.length).toBeGreaterThan(0);
      }
    }
    const withHint = pack.questions.filter((question) => question.hint !== undefined);
    expect(withHint.length).toBeGreaterThan(0);
    for (const question of withHint) {
      expect(question.hint!.trim().length).toBeGreaterThan(0);
    }
  });

  it('keeps the gated range reachable: every game has levels past FREE_LEVEL_LIMIT', () => {
    const pack = provider.getContentPack();
    for (const game of pack.games) {
      const orders = pack.levels
        .filter((level) => level.gameId === game.id)
        .map((level) => level.order);
      expect(Math.max(...orders)).toBeGreaterThan(FREE_LEVEL_LIMIT);
    }
  });

  it('reuses existing questions only, never dropping or duplicating any question id', () => {
    const pack = provider.getContentPack();
    const referenced = new Set(pack.levels.flatMap((level) => level.questionIds));
    // Every authored question is still referenced by at least one level.
    for (const question of pack.questions) {
      expect(referenced.has(question.id)).toBe(true);
    }
    // Question ids stay unique, and every level reference resolves.
    expect(new Set(pack.questions.map((question) => question.id)).size).toBe(pack.questions.length);
    const levelIds = new Set(pack.levels.map((level) => level.id));
    for (const level of pack.levels) {
      for (const questionId of level.questionIds) {
        expect(pack.questions.some((question) => question.id === questionId)).toBe(true);
      }
    }
    expect(levelIds.size).toBe(pack.levels.length);
  });

  it('reports the snapshot version', () => {
    expect(provider.version).toBe(BUNDLED_VERSION);
  });
});
