import { describe, expect, it } from '@jest/globals';

import {
  MAX_QUESTIONS_PER_REQUEST,
  extractQuestions,
  generateQuestions,
  parseJson,
  toQuestionFragments,
  validateGeneratedBatch,
  validateGeneratedQuestion,
  type GenerationRequest,
  type ValidationContext,
} from '@/content/generation';
import type { FetchLike } from '@/content/generation/gemini';

const request: GenerationRequest = {
  skill: 'numeracy',
  gameId: 'game-count',
  gameName: 'Counting',
  ageBand: 'early',
  difficulty: 1,
  levelOrder: 1,
  kind: 'pick-one',
  count: 1,
};

const context: ValidationContext = {
  request,
  knownGameIds: ['game-count', 'game-pattern'],
  maxLevelOrder: 12,
};

function goodQuestion(overrides: Record<string, unknown> = {}) {
  return {
    id: 'q-generated-1',
    gameId: 'game-count',
    levelOrder: 1,
    kind: 'pick-one',
    prompt: 'How many apples are there?',
    options: ['1', '2', '3'],
    correctAnswer: '2',
    explanation: 'Count them one at a time.',
    ...overrides,
  };
}

function reasonsFor(raw: unknown): string[] {
  return validateGeneratedQuestion(raw, context)?.reasons ?? [];
}

describe('validateGeneratedQuestion', () => {
  it('accepts a well-formed question by returning no rejection', () => {
    expect(validateGeneratedQuestion(goodQuestion(), context)).toBeNull();
  });

  it('rejects a non-object', () => {
    expect(reasonsFor('nope')).toContain('invalid_type');
    expect(reasonsFor([goodQuestion()])).toContain('invalid_type');
  });

  it('reports every missing required field', () => {
    expect(reasonsFor({})).toEqual(expect.arrayContaining(['missing_field']));
    expect(reasonsFor({ id: 'x' })).toContain('missing_field');
  });

  it('rejects an unknown question kind', () => {
    expect(reasonsFor(goodQuestion({ kind: 'free-text' }))).toContain('unknown_kind');
  });

  it('rejects a game that is not in the pack', () => {
    expect(reasonsFor(goodQuestion({ gameId: 'game-unknown' }))).toContain('unknown_game');
  });

  it('rejects a level beyond the pack', () => {
    expect(reasonsFor(goodQuestion({ levelOrder: 99 }))).toContain('invalid_level');
    expect(reasonsFor(goodQuestion({ levelOrder: 0 }))).toContain('invalid_level');
  });

  it('rejects an age band outside the supported set', () => {
    expect(reasonsFor(goodQuestion({ ageBand: 'teen' }))).toContain('invalid_age_band');
  });

  it('rejects a difficulty outside 1-5', () => {
    expect(reasonsFor(goodQuestion({ difficulty: 0 }))).toContain('invalid_difficulty');
    expect(reasonsFor(goodQuestion({ difficulty: 6 }))).toContain('invalid_difficulty');
  });

  it('rejects a blank explanation', () => {
    expect(reasonsFor(goodQuestion({ explanation: '  ' }))).toContain('empty_string');
  });

  it('rejects a blank misconception tag', () => {
    expect(reasonsFor(goodQuestion({ misconceptionTag: '' }))).toContain('empty_string');
  });

  it('rejects an empty prompt, id, or string field', () => {
    expect(reasonsFor(goodQuestion({ prompt: '   ' }))).toContain('empty_string');
    expect(reasonsFor(goodQuestion({ id: '' }))).toContain('empty_string');
  });

  it('rejects a prompt that is too short or too long', () => {
    expect(reasonsFor(goodQuestion({ prompt: 'a' }))).toContain('prompt_too_short');
    expect(reasonsFor(goodQuestion({ prompt: 'x'.repeat(201) }))).toContain('prompt_too_long');
  });

  it('requires options for the kinds that present them', () => {
    const noOptions = goodQuestion({ options: undefined });
    expect(reasonsFor(noOptions)).toContain('options_required');
  });

  it('rejects an option list outside the allowed size', () => {
    expect(
      reasonsFor(goodQuestion({ options: ['only-one'], correctAnswer: 'only-one' })),
    ).toContain('option_count_out_of_range');
    const many = Array.from({ length: 7 }, (_, index) => String(index));
    expect(reasonsFor(goodQuestion({ options: many, correctAnswer: '0' }))).toContain(
      'option_count_out_of_range',
    );
  });

  it('rejects duplicate options', () => {
    expect(reasonsFor(goodQuestion({ options: ['2', '2', '3'], correctAnswer: '2' }))).toContain(
      'duplicate_option',
    );
  });

  it('rejects an over-long option', () => {
    const long = ['x'.repeat(121), '2', '3'];
    expect(reasonsFor(goodQuestion({ options: long, correctAnswer: long[0] }))).toContain(
      'option_too_long',
    );
  });

  it('rejects a correct answer that is not among the options', () => {
    expect(reasonsFor(goodQuestion({ correctAnswer: '99' }))).toContain(
      'correct_answer_not_in_options',
    );
  });

  it('collects several reasons at once rather than stopping at the first', () => {
    const reasons = reasonsFor(goodQuestion({ kind: 'free-text', gameId: 'nope', prompt: '' }));
    expect(reasons).toEqual(
      expect.arrayContaining(['unknown_kind', 'unknown_game', 'empty_string']),
    );
  });
});

describe('validateGeneratedBatch', () => {
  it('accepts a fully valid batch', () => {
    const result = validateGeneratedBatch(
      [goodQuestion(), goodQuestion({ id: 'q-generated-2' })],
      context,
    );
    expect(result.accepted).toHaveLength(2);
    expect(result.rejected).toEqual([]);
  });

  it('rejects a duplicate id within the same batch', () => {
    const result = validateGeneratedBatch([goodQuestion(), goodQuestion()], context);
    expect(result.accepted).toHaveLength(1);
    expect(result.rejected).toHaveLength(1);
    expect(result.rejected[0].reasons).toContain('duplicate_id');
  });

  it('rejects an empty batch', () => {
    const result = validateGeneratedBatch([], context);
    expect(result.accepted).toEqual([]);
  });

  it('gives a rejected question without a usable id a positional label', () => {
    const result = validateGeneratedBatch([goodQuestion(), { prompt: '' }], context);
    expect(result.rejected[0].id).toBe('#2');
  });
});

describe('toQuestionFragments', () => {
  it('maps validated questions onto the publishable fragment shape', () => {
    const fragments = toQuestionFragments([goodQuestion()], request, [
      { order: 1, levelId: 'level-count-1' },
    ]);
    expect(fragments).toHaveLength(1);
    expect(fragments[0]).toMatchObject({
      id: 'q-generated-1',
      gameId: 'game-count',
      levelId: 'level-count-1',
      order: 1,
      kind: 'pick-one',
      prompt: 'How many apples are there?',
    });
  });

  it('moves the correct answer to the front, because the engine reads options[0]', () => {
    // The model may return the options in any order. If they were copied through unchanged, the
    // published question would mark the wrong option correct.
    const [fragment] = toQuestionFragments(
      [goodQuestion({ options: ['1', '3', '2'], correctAnswer: '2' })],
      request,
      [{ order: 1, levelId: 'level-count-1' }],
    );
    expect(fragment.options).toEqual(['2', '1', '3']);
  });

  it('leaves the option order alone for the kinds where order is the answer', () => {
    const sequence = toQuestionFragments(
      [
        {
          id: 'q-seq',
          kind: 'sequence',
          prompt: 'Put the story in order',
          options: ['first', 'second', 'third'],
          correctAnswer: 'first',
        },
      ],
      request,
      [{ order: 1, levelId: 'level-count-1' }],
    );
    expect(sequence[0].options).toEqual(['first', 'second', 'third']);
  });

  it('keeps a correct answer that is already first without reordering', () => {
    const [fragment] = toQuestionFragments(
      [goodQuestion({ options: ['2', '1', '3'], correctAnswer: '2' })],
      request,
      [],
    );
    expect(fragment.options).toEqual(['2', '1', '3']);
  });

  it('leaves options untouched when the correct answer is absent from them', () => {
    // Validation rejects this shape, but the mapping must still be total and never drop an option.
    const [fragment] = toQuestionFragments(
      [goodQuestion({ options: ['1', '2', '3'], correctAnswer: 'missing' })],
      request,
      [],
    );
    expect(fragment.options).toEqual(['1', '2', '3']);
  });

  it('falls back to a level id derived from the request when no position is supplied', () => {
    const fragments = toQuestionFragments([goodQuestion()], request, []);
    expect(fragments[0].levelId).toBe('level-game-count-1');
  });

  it('returns nothing for no questions', () => {
    expect(toQuestionFragments([], request, [])).toEqual([]);
  });

  it('carries the authored explanation and misconception tag into the fragment', () => {
    const [fragment] = toQuestionFragments(
      [
        goodQuestion({
          explanation: 'Count them one at a time.',
          misconceptionTag: 'off-by-one',
        }),
      ],
      request,
      [{ order: 1, levelId: 'level-count-1' }],
    );
    expect(fragment.explanation).toBe('Count them one at a time.');
    expect(fragment.misconceptionTags).toEqual(['off-by-one']);
  });
});

describe('parseJson', () => {
  it('parses plain JSON', () => {
    expect(parseJson('{"questions":[]}')).toEqual({ questions: [] });
  });

  it('strips a code fence the model may have added', () => {
    expect(parseJson('```json\n{"questions":[]}\n```')).toEqual({ questions: [] });
    expect(parseJson('```\n[1,2]\n```')).toEqual([1, 2]);
  });

  it('returns null for text that is not JSON at all', () => {
    expect(parseJson('sorry, I cannot help with that')).toBeNull();
    expect(parseJson('')).toBeNull();
  });
});

describe('extractQuestions', () => {
  it('accepts the schema shape and a bare array', () => {
    expect(extractQuestions({ questions: [1] })).toEqual([1]);
    expect(extractQuestions([1, 2])).toEqual([1, 2]);
  });

  it('returns null when there is no questions array', () => {
    expect(extractQuestions({ nope: [] })).toBeNull();
    expect(extractQuestions(null)).toBeNull();
    expect(extractQuestions('text')).toBeNull();
  });
});

describe('generateQuestions', () => {
  function fetchReturning(text: string): { fetchImpl: FetchLike; calls: unknown[] } {
    const calls: unknown[] = [];
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init });
      return {
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
      };
    };
    return { fetchImpl, calls };
  }

  it('fails with missing_api_key before making a request', async () => {
    const result = await generateQuestions(request, {
      context: { knownGameIds: context.knownGameIds, maxLevelOrder: context.maxLevelOrder },
      call: { apiKey: '' },
    });
    expect(result).toEqual({
      ok: false,
      rejected: [],
      failure: expect.objectContaining({ code: 'missing_api_key' }),
    });
  });

  it('fails with count_out_of_range before making a request', async () => {
    const { fetchImpl, calls } = fetchReturning('{}');
    const result = await generateQuestions(
      { ...request, count: MAX_QUESTIONS_PER_REQUEST + 1 },
      {
        context: { knownGameIds: context.knownGameIds, maxLevelOrder: 12 },
        call: { apiKey: 'k', fetchImpl },
      },
    );
    expect(result).toMatchObject({ ok: false, failure: { code: 'count_out_of_range' } });
    expect(calls).toHaveLength(0);
  });

  it('returns accepted questions on a fully valid response', async () => {
    const { fetchImpl } = fetchReturning(JSON.stringify({ questions: [goodQuestion()] }));
    const result = await generateQuestions(request, {
      context: { knownGameIds: context.knownGameIds, maxLevelOrder: 12 },
      call: { apiKey: 'k', fetchImpl },
    });
    expect(result).toMatchObject({ ok: true, model: 'gemini-3.5-flash-lite' });
    expect(result.ok && result.questions).toHaveLength(1);
  });

  it('fails the whole batch when any question is invalid, so nothing can be published', async () => {
    const { fetchImpl } = fetchReturning(
      JSON.stringify({ questions: [goodQuestion(), goodQuestion({ id: 'q2', prompt: '' })] }),
    );
    const result = await generateQuestions(request, {
      context: { knownGameIds: context.knownGameIds, maxLevelOrder: 12 },
      call: { apiKey: 'k', fetchImpl },
    });
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.failure).toBeNull();
    expect(result.ok === false && result.rejected).toHaveLength(1);
  });

  it('fails with invalid_json for a fenced or unparseable response', async () => {
    const { fetchImpl } = fetchReturning('I am sorry, I cannot do that.');
    const result = await generateQuestions(request, {
      context: { knownGameIds: context.knownGameIds, maxLevelOrder: 12 },
      call: { apiKey: 'k', fetchImpl },
    });
    expect(result).toMatchObject({ ok: false, failure: { code: 'invalid_json' } });
  });

  it('fails with invalid_json when the questions array is missing', async () => {
    const { fetchImpl } = fetchReturning(JSON.stringify({ items: [] }));
    const result = await generateQuestions(request, {
      context: { knownGameIds: context.knownGameIds, maxLevelOrder: 12 },
      call: { apiKey: 'k', fetchImpl },
    });
    expect(result).toMatchObject({ ok: false, failure: { code: 'invalid_json' } });
  });

  it('propagates a typed API failure', async () => {
    const fetchImpl: FetchLike = async () => ({
      ok: false,
      status: 429,
      json: async () => ({ error: { message: 'quota' } }),
    });
    const result = await generateQuestions(request, {
      context: { knownGameIds: context.knownGameIds, maxLevelOrder: 12 },
      call: { apiKey: 'k', fetchImpl },
    });
    expect(result).toMatchObject({
      ok: false,
      failure: { code: 'rate_limited', message: 'quota' },
    });
  });

  it('propagates a safety block', async () => {
    const blockedImpl: FetchLike = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ promptFeedback: { blockReason: 'SAFETY' } }),
    });
    const result = await generateQuestions(request, {
      context: { knownGameIds: context.knownGameIds, maxLevelOrder: 12 },
      call: { apiKey: 'k', fetchImpl: blockedImpl },
    });
    expect(result).toMatchObject({ ok: false, failure: { code: 'safety_blocked' } });
  });
});

describe('generated animations', () => {
  const scene = { kind: 'pop-in', emoji: '🍎', count: 4 };

  it('accepts a valid animated scene and carries it into the published question', () => {
    expect(reasonsFor(goodQuestion({ animation: scene }))).toEqual([]);
    const [fragment] = toQuestionFragments([goodQuestion({ animation: scene })], request, [
      { order: 1, levelId: 'level-count-1' },
    ]);
    expect(fragment?.visual).toEqual({ animation: scene });
  });

  it('rejects an invalid animated scene instead of repairing it', () => {
    expect(reasonsFor(goodQuestion({ animation: { kind: 'explode', emoji: '🍎' } }))).toContain(
      'invalid_animation',
    );
    expect(reasonsFor(goodQuestion({ animation: { ...scene, count: 99 } }))).toContain(
      'invalid_animation',
    );
  });

  it('leaves questions without an animation untouched', () => {
    const [fragment] = toQuestionFragments([goodQuestion()], request, [
      { order: 1, levelId: 'level-count-1' },
    ]);
    expect(fragment?.visual).toBeUndefined();
  });
});

describe('generated pick-many answers', () => {
  const many = (extra: Record<string, unknown>) =>
    goodQuestion({
      kind: 'pick-many',
      options: ['tree', 'rock', 'bird'],
      correctAnswer: undefined,
      ...extra,
    });

  it('keeps the correct subset as answers on the published question', () => {
    expect(reasonsFor(many({ correctAnswers: ['tree', 'bird'] }))).toEqual([]);
    const [fragment] = toQuestionFragments(
      [many({ correctAnswers: ['tree', 'bird'] })],
      { ...request, kind: 'pick-many' },
      [{ order: 1, levelId: 'level-count-1' }],
    );
    expect(fragment?.answers).toEqual(['tree', 'bird']);
  });

  it('rejects answers outside the options, or a question with no wrong choice', () => {
    expect(reasonsFor(many({ correctAnswers: ['cloud'] }))).toContain(
      'correct_answer_not_in_options',
    );
    expect(reasonsFor(many({ correctAnswers: ['tree', 'rock', 'bird'] }))).toContain(
      'correct_answer_not_in_options',
    );
  });
});
