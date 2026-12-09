import { describe, expect, it } from '@jest/globals';

import type { SessionResult } from '@/game/types';
import { achievementsEarned } from '@/progression/achievements';
import {
  applySessionOutcome,
  MAX_SESSION_LOG,
  outcomeFromResult,
  starsForAccuracy,
  xpForOutcome,
} from '@/progression/rules';
import { emptyProgression } from '@/progression/types';
import type { SessionOutcome } from '@/progression/types';

import { buildPack } from './fixtures';

/** Each default call is a distinct play session, so accumulation assertions still hold. */
let outcomeCounter = 0;

function outcome(partial: Partial<SessionOutcome>): SessionOutcome {
  outcomeCounter += 1;
  return {
    gameId: 'game-count',
    levelId: 'count-level-1',
    levelOrder: 1,
    score: 300,
    accuracy: 1,
    correct: 3,
    total: 3,
    rewardedIds: ['reward-a'],
    completedAt: 1000,
    sessionId: `test-session-${outcomeCounter}`,
    ...partial,
  };
}

describe('starsForAccuracy', () => {
  it('awards three, two, or one star by deterministic bands', () => {
    expect(starsForAccuracy(1)).toBe(3);
    expect(starsForAccuracy(0.9)).toBe(3);
    expect(starsForAccuracy(0.89)).toBe(2);
    expect(starsForAccuracy(0.5)).toBe(2);
    expect(starsForAccuracy(0.49)).toBe(1);
    expect(starsForAccuracy(0)).toBe(1);
  });
});

describe('xpForOutcome', () => {
  it('follows the fixed formula score + correct*5 + rewards*15', () => {
    expect(xpForOutcome(outcome({ score: 300, correct: 3, rewardedIds: ['reward-a'] }))).toBe(330);
    expect(xpForOutcome(outcome({ score: 0, correct: 0, rewardedIds: [] }))).toBe(0);
  });
});

describe('applySessionOutcome', () => {
  const pack = buildPack();

  it('updates game, level, totals, rewards, skills, and achievements', () => {
    const state = applySessionOutcome(emptyProgression(), outcome({ completedAt: 5 }), pack);
    expect(state.totalXp).toBe(330);
    expect(state.totalStars).toBe(3);
    expect(state.games['game-count'].plays).toBe(1);
    expect(state.games['game-count'].levels['count-level-1']).toMatchObject({
      plays: 1,
      bestScore: 300,
      bestAccuracy: 1,
      bestStars: 3,
      lastCompletedAt: 5,
    });
    expect(state.collectedRewardIds).toEqual(['reward-a']);
    expect(state.skills['skill-numeracy']).toEqual({ plays: 1, correct: 3, total: 3 });
    expect(state.skills['skill-logic']).toBeUndefined();
    expect(state.achievedKeys).toContain('first-play');
    expect(state.achievedKeys).toContain('first-reward');
    expect(state.achievedKeys).toContain('star-perfect');
    expect(state.achievedKeys).not.toContain('explorer');
    expect(state.achievedKeys).not.toContain('no-such-rule');
    expect(state.updatedAt).toBe(5);
  });

  it('keeps bests when a later play scores lower but accumulates plays and totals', () => {
    let state = applySessionOutcome(
      emptyProgression(),
      outcome({ score: 300, accuracy: 1, correct: 3, completedAt: 1 }),
      pack,
    );
    state = applySessionOutcome(
      state,
      outcome({ score: 100, accuracy: 0.33, correct: 1, total: 3, completedAt: 2 }),
      pack,
    );
    const level = state.games['game-count'].levels['count-level-1'];
    expect(level.plays).toBe(2);
    expect(level.bestScore).toBe(300);
    expect(level.bestAccuracy).toBe(1);
    expect(level.bestStars).toBe(3);
    expect(level.lastCompletedAt).toBe(2);
    expect(state.games['game-count'].xpEarned).toBe(450);
    expect(state.skills['skill-numeracy']).toEqual({ plays: 2, correct: 4, total: 6 });
  });

  it('merges reward ids idempotently and never duplicates', () => {
    let state = applySessionOutcome(
      emptyProgression(),
      outcome({ rewardedIds: ['reward-a'] }),
      pack,
    );
    state = applySessionOutcome(state, outcome({ rewardedIds: ['reward-a', 'reward-b'] }), pack);
    expect(state.collectedRewardIds.sort()).toEqual(['reward-a', 'reward-b']);
  });

  it('earns the explorer achievement only after every game is played', () => {
    let state = applySessionOutcome(emptyProgression(), outcome({}), pack);
    state = applySessionOutcome(
      state,
      outcome({ gameId: 'game-pattern', levelId: 'pattern-level-1', levelOrder: 1 }),
      pack,
    );
    expect(achievementsEarned(pack, state).map((entry) => entry.key)).toContain('explorer');
  });
});

describe('applySessionOutcome sessions log', () => {
  const pack = buildPack();

  it('appends one minimal session per completed play', () => {
    const state = applySessionOutcome(
      emptyProgression(),
      outcome({ score: 300, accuracy: 1, correct: 3, rewardedIds: ['reward-a'], completedAt: 5 }),
      pack,
    );
    expect(state.sessions).toEqual([
      {
        gameId: 'game-count',
        gameName: 'Counting',
        stars: 3,
        xp: 330,
        completedAt: 5,
        sessionId: expect.any(String) as unknown as string,
      },
    ]);
  });

  it('keeps only the most recent MAX_SESSION_LOG sessions', () => {
    let state = emptyProgression();
    for (let i = 0; i < MAX_SESSION_LOG + 5; i += 1) {
      state = applySessionOutcome(
        state,
        outcome({ score: 0, accuracy: 0, correct: 0, total: 0, rewardedIds: [], completedAt: i }),
        pack,
      );
    }
    expect(state.sessions).toHaveLength(MAX_SESSION_LOG);
    expect(state.sessions[0].completedAt).toBe(5);
    expect(state.sessions[MAX_SESSION_LOG - 1].completedAt).toBe(MAX_SESSION_LOG + 4);
  });
});

describe('outcomeFromResult', () => {
  it('derives an outcome from a session result', () => {
    const result = {
      gameId: 'game-count',
      gameName: 'Counting',
      levelId: 'count-level-1',
      levelOrder: 1,
      attempts: [
        { questionId: 'q1', correct: true, overtime: false },
        { questionId: 'q2', correct: false, overtime: false },
      ],
      score: 100,
      accuracy: 0.5,
      rewarded: [{ id: 'reward-a', kind: 'badge', name: 'Buddy' }],
    } as unknown as SessionResult;
    expect(outcomeFromResult(result, 42)).toMatchObject({
      gameId: 'game-count',
      levelId: 'count-level-1',
      correct: 1,
      total: 2,
      rewardedIds: ['reward-a'],
      completedAt: 42,
    });
  });
});

describe('applySessionOutcome demonstrated misconception tags', () => {
  const pack = buildPack();

  function stateWith(tags: string[]) {
    const state = emptyProgression();
    state.demonstratedMisconceptionTags = [...tags];
    return state;
  }

  it('accumulates demonstrated tags in first-seen order', () => {
    const state = applySessionOutcome(
      stateWith([]),
      outcome({ sessionId: 'tag-session-1' }),
      pack,
      ['off-by-one', 'counted-twice'],
    );
    expect(state.demonstratedMisconceptionTags).toEqual(['off-by-one', 'counted-twice']);
  });

  it('appends to tags already recorded, preserving order and uniqueness', () => {
    const state = applySessionOutcome(
      stateWith(['off-by-one']),
      outcome({ sessionId: 'tag-session-2' }),
      pack,
      ['counted-twice', 'off-by-one'],
    );
    expect(state.demonstratedMisconceptionTags).toEqual(['off-by-one', 'counted-twice']);
  });

  it('never double-records a tag when the same session replays', () => {
    const once = applySessionOutcome(stateWith([]), outcome({ sessionId: 'tag-session-3' }), pack, [
      'off-by-one',
    ]);
    const twice = applySessionOutcome(once, outcome({ sessionId: 'tag-session-3' }), pack, [
      'off-by-one',
    ]);
    expect(twice).toBe(once);
    expect(twice.demonstratedMisconceptionTags).toEqual(['off-by-one']);
  });

  it('records nothing when the outcome is supplied without tags', () => {
    const state = applySessionOutcome(stateWith([]), outcome({ sessionId: 'tag-session-4' }), pack);
    expect(state.demonstratedMisconceptionTags).toEqual([]);
  });
});
