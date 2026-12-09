import { describe, expect, it } from '@jest/globals';

import { applyTeachCompletion, hasTaughtPromptSet } from '@/progression';
import { emptyProgression } from '@/progression/types';

describe('applyTeachCompletion', () => {
  it('records the taught prompt set and sets updatedAt, granting no rewards', () => {
    const state = applyTeachCompletion(emptyProgression(), 'count-together', 7);
    expect(hasTaughtPromptSet(state, 'count-together')).toBe(true);
    expect(state.taughtPromptIds).toEqual(['count-together']);
    expect(state.collectedRewardIds).toEqual([]);
    expect(state.updatedAt).toBe(7);
  });

  it('is idempotent: a repeated finish cannot re-record', () => {
    const once = applyTeachCompletion(emptyProgression(), 'count-together', 1);
    const twice = applyTeachCompletion(once, 'count-together', 2);
    expect(twice).toBe(once);
    expect(twice.updatedAt).toBe(1);
  });

  it('records sets in order and keeps them separate from everything else', () => {
    const first = applyTeachCompletion(emptyProgression(), 'count-together', 1);
    const second = applyTeachCompletion(first, 'shapes-out-loud', 2);
    expect(second.taughtPromptIds).toEqual(['count-together', 'shapes-out-loud']);
    expect(second.completedQuestIds).toEqual([]);
    expect(second.games).toEqual({});
    expect(hasTaughtPromptSet(second, 'shapes-out-loud')).toBe(true);
    expect(hasTaughtPromptSet(second, 'unknown-set')).toBe(false);
  });
});
