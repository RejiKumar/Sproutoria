import { describe, expect, it } from '@jest/globals';

import type { AnswerEvaluation, QuestionAttempt } from '@/game/types';

import { computeAccuracy, computeAttemptScore } from '@/game/scoring';
import { createTiming } from '@/game/timing';

describe('computeAttemptScore', () => {
  it('scores full for correct on time', () => {
    expect(computeAttemptScore({ correct: true }, false)).toBe(100);
  });

  it('scores half for correct overtime', () => {
    expect(computeAttemptScore({ correct: true }, true)).toBe(50);
  });

  it('scores zero for incorrect', () => {
    expect(computeAttemptScore({ correct: false }, false)).toBe(0);
    expect(computeAttemptScore({ correct: false, manual: true }, false)).toBe(0);
  });
});

describe('computeAccuracy', () => {
  const attempt = (evaluated: AnswerEvaluation): QuestionAttempt => ({
    question: { id: 'q', gameId: 'g', order: 1, kind: 'open', prompt: 'P' },
    evaluation: evaluated,
    submittedAt: 0,
    submittedAnswer: null,
    overtime: false,
  });

  it('returns 0 for no attempts', () => {
    expect(computeAccuracy([])).toBe(0);
  });

  it('returns correct/total ratio', () => {
    expect(
      computeAccuracy([
        attempt({ correct: true }),
        attempt({ correct: true }),
        attempt({ correct: false }),
      ]),
    ).toBeCloseTo(2 / 3);
  });
});

describe('createTiming', () => {
  const startedAt = 1000;

  it('reports elapsed and remaining within a limit', () => {
    const timing = createTiming(startedAt, 10, 3000);
    expect(timing.elapsed).toBe(2000);
    expect(timing.remaining).toBe(8000);
    expect(timing.overtime).toBe(false);
  });

  it('flags overtime past the limit, remaining floors at zero', () => {
    const timing = createTiming(startedAt, 10, 12000);
    expect(timing.overtime).toBe(true);
    expect(timing.remaining).toBe(0);
  });
});
