import { describe, expect, it } from '@jest/globals';

import type { ContentPack } from '@/data/model/content';
import {
  applyAttempts,
  dueCount,
  dueQuestionIds,
  normaliseReviewState,
  type ReviewState,
} from '@/review';
import { reviewMessage } from '@/review';

const day = (d: number) => new Date(2026, 10, d, 10);
const pack = {
  questions: [
    { id: 'a', kind: 'pick-one' },
    { id: 'b', kind: 'pick-one' },
    { id: 'c', kind: 'pick-one' },
    { id: 'typed', kind: 'open' },
  ],
} as unknown as ContentPack;

describe('spaced repetition rules', () => {
  it('schedules a first correct answer one day out, in box 1', () => {
    const next = applyAttempts({}, [{ questionId: 'a', correct: true }], day(10));
    expect(next.a).toEqual({ box: 1, dueDay: '2026-11-11' });
  });

  it('climbs on correct answers up to the top box and widens the gap', () => {
    let s: ReviewState = {};
    const dues: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      s = applyAttempts(s, [{ questionId: 'a', correct: true }], day(1));
      dues.push(s.a.dueDay);
    }
    expect(s.a.box).toBe(5);
    expect(dues[0]).toBe('2026-11-02');
    expect(dues[4]).toBe('2026-12-01');
  });

  it('drops to box 1 on a miss', () => {
    let s = applyAttempts({}, [{ questionId: 'a', correct: true }], day(1));
    s = applyAttempts(s, [{ questionId: 'a', correct: true }], day(2));
    s = applyAttempts(s, [{ questionId: 'a', correct: false }], day(5));
    expect(s.a).toEqual({ box: 1, dueDay: '2026-11-06' });
  });

  it('lists only due, reviewable questions, most overdue first', () => {
    const s: ReviewState = {
      a: { box: 2, dueDay: '2026-11-09' },
      b: { box: 1, dueDay: '2026-11-08' },
      c: { box: 1, dueDay: '2026-11-20' },
      typed: { box: 1, dueDay: '2026-11-01' },
      gone: { box: 1, dueDay: '2026-11-01' },
    };
    expect(dueQuestionIds(s, pack, day(10))).toEqual(['b', 'a']);
    expect(dueQuestionIds(s, pack, day(10), 1)).toEqual(['b']);
    expect(dueCount(s, pack, day(10))).toBe(2);
    expect(dueCount(s, pack, day(25))).toBe(3);
  });

  it('drops corrupt saved cards', () => {
    expect(
      normaliseReviewState({
        ok: { box: 3, dueDay: '2026-11-01' },
        bad1: { box: 9, dueDay: '2026-11-01' },
        bad2: { box: 1, dueDay: 'soon' },
      }),
    ).toEqual({ ok: { box: 3, dueDay: '2026-11-01' } });
    expect(normaliseReviewState(null)).toEqual({});
  });

  it('words the card message with correct plurals', () => {
    expect(reviewMessage(1)).toContain('1 thing is');
    expect(reviewMessage(4)).toContain('4 things are');
  });
});
