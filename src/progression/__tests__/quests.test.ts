import { describe, expect, it } from '@jest/globals';

import { applyQuestCompletion, hasCompletedQuest } from '@/progression';
import { emptyProgression } from '@/progression/types';

describe('applyQuestCompletion', () => {
  it('marks the quest completed and grants exactly its declared rewards', () => {
    const state = applyQuestCompletion(
      emptyProgression(),
      'quest-read-a-book',
      ['reward-word-badge'],
      5,
    );
    expect(hasCompletedQuest(state, 'quest-read-a-book')).toBe(true);
    expect(state.completedQuestIds).toEqual(['quest-read-a-book']);
    expect(state.collectedRewardIds).toEqual(['reward-word-badge']);
    expect(state.updatedAt).toBe(5);
  });

  it('is idempotent: confirming again cannot double-award', () => {
    const once = applyQuestCompletion(emptyProgression(), 'quest-a', ['reward-star'], 1);
    const twice = applyQuestCompletion(once, 'quest-a', ['reward-star'], 2);
    expect(twice).toBe(once);
    expect(twice.collectedRewardIds).toEqual(['reward-star']);
    expect(twice.updatedAt).toBe(1);
  });

  it('merges quest rewards into the child’s collected awards without duplicating', () => {
    const base = { ...emptyProgression(), collectedRewardIds: ['reward-badge'] };
    const state = applyQuestCompletion(base, 'quest-b', ['reward-coin', 'reward-badge'], 1);
    expect(state.collectedRewardIds).toEqual(['reward-badge', 'reward-coin']);
  });

  it('records quest completions in order, distinct from adventures', () => {
    const first = applyQuestCompletion(emptyProgression(), 'quest-a', [], 1);
    const second = applyQuestCompletion(first, 'quest-b', [], 2);
    expect(second.completedQuestIds).toEqual(['quest-a', 'quest-b']);
    expect(second.completedAdventureIds).toEqual([]);
    expect(hasCompletedQuest(second, 'quest-c')).toBe(false);
  });
});

describe('hasCompletedQuest', () => {
  it('is false for an empty progression', () => {
    expect(hasCompletedQuest(emptyProgression(), 'quest-a')).toBe(false);
  });
});
