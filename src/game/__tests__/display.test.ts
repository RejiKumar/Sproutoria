import { describe, expect, it } from '@jest/globals';

import { displayOptions } from '@/game/display';
import type { QuestionDefinition } from '@/data/model/content';

function question(overrides: Partial<QuestionDefinition>): QuestionDefinition {
  return {
    id: 'q1',
    gameId: 'game-1',
    order: 1,
    kind: 'pick-one',
    prompt: 'Pick one',
    options: ['one', 'two', 'three', 'four'],
    ...overrides,
  };
}

describe('displayOptions', () => {
  it('is stable for the same question and index', () => {
    const q = question({});
    expect(displayOptions(q, 0)).toEqual(displayOptions(q, 0));
  });

  it('changes order across indices for a question with at least three options', () => {
    const q = question({});
    const first = displayOptions(q, 0);
    const different = [1, 2, 3, 4, 5].map((index) => displayOptions(q, index));
    expect(different.some((order) => order.join(',') !== first.join(','))).toBe(true);
  });

  it('always returns exactly the question options (no additions or removals)', () => {
    const q = question({});
    const expected = new Set(q.options);
    for (let index = 0; index < 6; index += 1) {
      const order = displayOptions(q, index);
      expect(order).toHaveLength(q.options!.length);
      expect(new Set(order)).toEqual(expected);
    }
  });

  it('returns options unchanged for open questions', () => {
    const q = question({ kind: 'open', options: [] });
    expect(displayOptions(q, 0)).toEqual([]);
  });

  it('returns options unchanged for fewer than two options', () => {
    const q = question({ options: ['only'] });
    expect(displayOptions(q, 0)).toEqual(['only']);
  });
});
