import { describe, expect, it } from '@jest/globals';

import type { QuestionDefinition } from '@/data/model/content';

import { evaluateAnswer, normalizeAnswer } from '@/game/rules';

function question(kind: QuestionDefinition['kind'], options?: string[]): QuestionDefinition {
  return { id: 'q', gameId: 'g', order: 1, kind, prompt: 'Prompt', options };
}

describe('normalizeAnswer', () => {
  it('maps null to empty array', () => {
    expect(normalizeAnswer(null)).toEqual([]);
  });

  it('maps a string to a single-item array', () => {
    expect(normalizeAnswer('b')).toEqual(['b']);
  });

  it('maps an array to strings', () => {
    expect(normalizeAnswer(['a', 1] as unknown[])).toEqual(['a', '1']);
  });
});

describe('evaluateAnswer', () => {
  it('pick-one correct when submitted value equals options[0]', () => {
    const result = evaluateAnswer(question('pick-one', ['apple', 'banana']), 'apple');
    expect(result).toEqual({ correct: true });
  });

  it('pick-one incorrect for any other single value', () => {
    const result = evaluateAnswer(question('pick-one', ['apple', 'banana']), 'banana');
    expect(result).toEqual({ correct: false });
  });

  it('pick-one incorrect when submitting multiple values', () => {
    const result = evaluateAnswer(question('pick-one', ['apple', 'banana']), ['apple', 'banana']);
    expect(result).toEqual({ correct: false });
  });

  it('pick-many correct when the set matches regardless of order', () => {
    const options = ['red', 'green', 'blue'];
    const result = evaluateAnswer(question('pick-many', options), ['blue', 'red', 'green']);
    expect(result).toEqual({ correct: true });
  });

  it('pick-many incorrect on missing or extra options', () => {
    expect(evaluateAnswer(question('pick-many', ['a', 'b']), ['a'])).toEqual({ correct: false });
    expect(evaluateAnswer(question('pick-many', ['a', 'b']), ['a', 'b', 'c'])).toEqual({
      correct: false,
    });
  });

  it('pick-many treats duplicate option values as a single set member', () => {
    const options = ['star', 'star', 'moon'];
    expect(evaluateAnswer(question('pick-many', options), ['star', 'moon'])).toEqual({
      correct: true,
    });
    expect(evaluateAnswer(question('pick-many', options), ['star', 'star', 'moon'])).toEqual({
      correct: true,
    });
    expect(evaluateAnswer(question('pick-many', options), ['star'])).toEqual({ correct: false });
  });

  it('pick-many with answers: only the right subset is correct, distractors must be left out', () => {
    const q: QuestionDefinition = {
      ...question('pick-many', ['tree', 'rock', 'bird', 'toy']),
      answers: ['tree', 'bird'],
    };
    expect(evaluateAnswer(q, ['bird', 'tree'])).toEqual({ correct: true });
    expect(evaluateAnswer(q, ['tree', 'bird', 'rock'])).toEqual({ correct: false });
    expect(evaluateAnswer(q, ['tree'])).toEqual({ correct: false });
    // Selecting everything is no longer enough.
    expect(evaluateAnswer(q, ['tree', 'rock', 'bird', 'toy'])).toEqual({ correct: false });
  });

  it('sequence correct in exact order only', () => {
    const options = ['first', 'second', 'third'];
    expect(evaluateAnswer(question('sequence', options), ['first', 'second', 'third'])).toEqual({
      correct: true,
    });
    expect(evaluateAnswer(question('sequence', options), ['third', 'second', 'first'])).toEqual({
      correct: false,
    });
  });

  it('match accepts orientation-independent pairs', () => {
    const options = ['cat=meow', 'dog=bark'];
    expect(evaluateAnswer(question('match', options), ['meow=cat', 'bark=dog'])).toEqual({
      correct: true,
    });
    expect(evaluateAnswer(question('match', options), ['cat=meow', 'dog=chirp'])).toEqual({
      correct: false,
    });
  });

  it('open accepts any non-empty submission and flags manual', () => {
    expect(evaluateAnswer(question('open'), 'anything')).toEqual({ correct: true, manual: true });
    expect(evaluateAnswer(question('open'), '')).toEqual({ correct: false, manual: true });
  });
});
