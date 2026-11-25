import type { ContentPack, QuestionDefinition } from '@/data/model/content';
import { dayKey } from '@/streak/rules';

/**
 * Spaced repetition (a Leitner ladder) over individual questions.
 *
 * A question climbs one box each time it is answered correctly and drops back to box 1 when it is
 * missed. Each box has a gap in days before the question is due again, so things a child knows come
 * back rarely and things they miss come back soon. Pure and deterministic: the clock is a parameter.
 */
export const BOX_GAP_DAYS = [1, 3, 7, 14, 30] as const;
export const MAX_BOX = BOX_GAP_DAYS.length;
export const DEFAULT_REVIEW_COUNT = 5;

export interface CardState {
  /** 1..MAX_BOX */
  box: number;
  /** Local day (YYYY-MM-DD) the question is next due. */
  dueDay: string;
}

export type ReviewState = Record<string, CardState>;

function addDays(day: string, days: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days));
}

export interface AttemptLike {
  questionId: string;
  correct: boolean;
}

/** Applies one session's attempts. A question seen twice in one session uses its last answer. */
export function applyAttempts(
  state: ReviewState,
  attempts: readonly AttemptLike[],
  now: Date,
): ReviewState {
  const today = dayKey(now);
  const next: ReviewState = { ...state };
  for (const attempt of attempts) {
    const previousBox = next[attempt.questionId]?.box ?? 0;
    const box = attempt.correct ? Math.min(MAX_BOX, previousBox + 1) : 1;
    next[attempt.questionId] = { box, dueDay: addDays(today, BOX_GAP_DAYS[box - 1]) };
  }
  return next;
}

/**
 * Questions due today or earlier, most overdue first, then lowest box, then id (so ties never depend
 * on object order). Questions that no longer exist in the pack, and typed-answer questions that
 * cannot be checked automatically, are skipped.
 */
export function dueQuestionIds(
  state: ReviewState,
  pack: ContentPack,
  now: Date,
  limit: number = DEFAULT_REVIEW_COUNT,
): string[] {
  const today = dayKey(now);
  const reviewable = new Set(
    pack.questions.filter((q: QuestionDefinition) => q.kind !== 'open').map((q) => q.id),
  );
  return Object.entries(state)
    .filter(([id, card]) => reviewable.has(id) && card.dueDay <= today)
    .sort(
      ([idA, a], [idB, b]) =>
        a.dueDay.localeCompare(b.dueDay) || a.box - b.box || idA.localeCompare(idB),
    )
    .slice(0, Math.max(0, Math.floor(limit)))
    .map(([id]) => id);
}

export function dueCount(state: ReviewState, pack: ContentPack, now: Date): number {
  return dueQuestionIds(state, pack, now, Number.MAX_SAFE_INTEGER).length;
}

export function normaliseReviewState(value: unknown): ReviewState {
  const result: ReviewState = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return result;
  }
  for (const [id, raw] of Object.entries(value)) {
    const card = raw as Partial<CardState> | null;
    if (
      card &&
      typeof card.box === 'number' &&
      Number.isInteger(card.box) &&
      card.box >= 1 &&
      card.box <= MAX_BOX &&
      typeof card.dueDay === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(card.dueDay)
    ) {
      result[id] = { box: card.box, dueDay: card.dueDay };
    }
  }
  return result;
}
