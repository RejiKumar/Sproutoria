import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import { emptyProgression } from '@/progression/types';
import type { ProgressionState } from '@/progression/types';

import { levelMastery, MASTERY_ACCURACY, MASTERY_PLAYS, REVIEW_ACCURACY } from '@/adaptive/rules';
import { recommendLevel } from '@/adaptive/recommend';

function makePack(orders: number[]): ContentPack {
  return {
    meta: { schemaVersion: 1, version: '0.0.0', packName: 'p', locale: 'en' },
    skills: [],
    worlds: [],
    games: [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }],
    levels: orders.map((order) => ({
      id: `level-${order}`,
      gameId: 'game-1',
      order,
      questionIds: [`q-${order}`],
      rewardIds: [],
    })),
    questions: orders.map((order) => ({
      id: `q-${order}`,
      gameId: 'game-1',
      order,
      kind: 'pick-one' as const,
      prompt: 'Pick',
      options: ['a', 'b'],
    })),
    rewards: [],
    characters: [],
    items: [],
    achievements: [],
    assets: [],
  };
}

const PACK = makePack([1, 2, 3]);

function master(gameId: string, levelId: string, completedAt: number): void {
  state.games[gameId] ??= {
    plays: 0,
    xpEarned: 0,
    starsEarned: 0,
    levels: {},
    lastPlayedAt: null,
  };
  const game = state.games[gameId]!;
  game.plays += 1;
  game.levels[levelId] = {
    plays: MASTERY_PLAYS,
    bestScore: 0,
    bestAccuracy: MASTERY_ACCURACY,
    bestStars: 3,
    lastCompletedAt: completedAt,
  };
}

function playOnce(gameId: string, levelId: string, accuracy: number, completedAt: number): void {
  state.games[gameId] ??= {
    plays: 0,
    xpEarned: 0,
    starsEarned: 0,
    levels: {},
    lastPlayedAt: null,
  };
  const game = state.games[gameId]!;
  game.plays += 1;
  game.levels[levelId] = {
    plays: 1,
    bestScore: 0,
    bestAccuracy: accuracy,
    bestStars: 1,
    lastCompletedAt: completedAt,
  };
}

let state: ProgressionState;

describe('recommendLevel', () => {
  it('recommends the first level with reason first on a fresh start', () => {
    const recommendation = recommendLevel(PACK, emptyProgression(), 'game-1');
    expect(recommendation).toEqual({ level: PACK.levels[0], reason: 'first' });
  });

  it('returns null when the game has no levels', () => {
    const emptyPack = makePack([]);
    expect(recommendLevel(emptyPack, emptyProgression(), 'game-1')).toBeNull();
  });

  it('recommends the unmastered frontier level as practice', () => {
    state = emptyProgression();
    playOnce('game-1', 'level-1', 0.6, 1);
    const recommendation = recommendLevel(PACK, state, 'game-1');
    expect(recommendation).toEqual({ level: PACK.levels[0], reason: 'practice' });
  });

  it('advances to the next level once the current level is mastered', () => {
    state = emptyProgression();
    master('game-1', 'level-1', 1);
    const recommendation = recommendLevel(PACK, state, 'game-1');
    expect(recommendation).toEqual({ level: PACK.levels[1], reason: 'next' });
  });

  it('recommends a played-but-unmastered frontier level as practice', () => {
    state = emptyProgression();
    master('game-1', 'level-1', 1);
    playOnce('game-1', 'level-2', 0.8, 2);
    const recommendation = recommendLevel(PACK, state, 'game-1');
    expect(recommendation).toEqual({ level: PACK.levels[1], reason: 'practice' });
  });

  it('keeps the most recent low-accuracy level for review regardless of the frontier', () => {
    state = emptyProgression();
    master('game-1', 'level-1', 1);
    playOnce('game-1', 'level-2', REVIEW_ACCURACY - 0.01, 2);
    const recommendation = recommendLevel(PACK, state, 'game-1');
    expect(recommendation).toEqual({ level: PACK.levels[1], reason: 'review' });
  });

  it('ends review once the recent level recovers accuracy', () => {
    state = emptyProgression();
    master('game-1', 'level-1', 1);
    playOnce('game-1', 'level-2', 0.7, 2);
    const recommendation = recommendLevel(PACK, state, 'game-1');
    expect(recommendation?.reason).not.toBe('review');
  });

  it('recommends the top unlocked level when everything is mastered', () => {
    state = emptyProgression();
    master('game-1', 'level-1', 1);
    master('game-1', 'level-2', 2);
    master('game-1', 'level-3', 3);
    const recommendation = recommendLevel(PACK, state, 'game-1');
    expect(recommendation).toEqual({ level: PACK.levels[2], reason: 'practice' });
  });

  it('never recommends a locked level', () => {
    state = emptyProgression();
    master('game-1', 'level-1', 1);
    const recommendation = recommendLevel(PACK, state, 'game-1');
    expect(recommendation?.level.id).toBe('level-2');
  });

  it('is deterministic for identical inputs', () => {
    state = emptyProgression();
    master('game-1', 'level-1', 1);
    playOnce('game-1', 'level-2', 0.85, 2);
    const first = recommendLevel(PACK, state, 'game-1');
    const second = recommendLevel(PACK, state, 'game-1');
    expect(second).toEqual(first);
  });

  it('levelMastery agrees with recommendation decisions', () => {
    state = emptyProgression();
    master('game-1', 'level-1', 1);
    const mastery = levelMastery(state, 'game-1', 'level-1');
    expect(mastery.mastered).toBe(true);
  });
});
