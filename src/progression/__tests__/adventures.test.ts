import { describe, expect, it } from '@jest/globals';

import { applyAdventureCompletion, hasCompletedAdventure } from '@/progression';
import { emptyProgression, type ProgressionState } from '@/progression/types';

describe('applyAdventureCompletion', () => {
  it('marks the adventure completed and grants its declared rewards', () => {
    const state = applyAdventureCompletion(
      emptyProgression(),
      'adventure-a',
      ['reward-coin', 'reward-badge'],
      100,
    );
    expect(hasCompletedAdventure(state, 'adventure-a')).toBe(true);
    expect(state.completedAdventureIds).toEqual(['adventure-a']);
    expect(state.collectedRewardIds).toEqual(['reward-coin', 'reward-badge']);
    expect(state.updatedAt).toBe(100);
  });

  it('is idempotent: a repeat completion changes nothing and cannot double-award', () => {
    const once = applyAdventureCompletion(emptyProgression(), 'adventure-a', ['reward-coin'], 100);
    const twice = applyAdventureCompletion(once, 'adventure-a', ['reward-coin'], 101);
    expect(twice).toBe(once);
    expect(twice.collectedRewardIds).toEqual(['reward-coin']);
    expect(twice.completedAdventureIds).toEqual(['adventure-a']);
    expect(twice.updatedAt).toBe(100);
  });

  it('merges rewards into what the child already collected, without duplicating', () => {
    const base: ProgressionState = { ...emptyProgression(), collectedRewardIds: ['reward-badge'] };
    const state = applyAdventureCompletion(base, 'adventure-b', ['reward-coin', 'reward-badge'], 1);
    expect(state.collectedRewardIds).toEqual(['reward-badge', 'reward-coin']);
  });

  it('records completions in order and per adventure', () => {
    const first = applyAdventureCompletion(emptyProgression(), 'adventure-a', [], 1);
    const second = applyAdventureCompletion(first, 'adventure-b', [], 2);
    expect(second.completedAdventureIds).toEqual(['adventure-a', 'adventure-b']);
    expect(hasCompletedAdventure(second, 'adventure-a')).toBe(true);
    expect(hasCompletedAdventure(second, 'adventure-c')).toBe(false);
  });

  it('fabricates no phantom level entry: an adventure is not a level', () => {
    // The whole point of a separate grant path: completing a story must not invent a `games` entry
    // that the world map, resources, and session history would then all have to explain.
    const state = applyAdventureCompletion(emptyProgression(), 'adventure-a', ['reward-coin'], 1);
    expect(state.games).toEqual({});
    expect(state.sessions).toEqual([]);
    expect(state.completedSessionIds).toEqual([]);
  });
});
