import type { QuestionDefinition } from '@/data/model/content';

import type { AnswerEvaluation } from '@/game/types';

export type NormalizedAnswer = string[];

export function normalizeAnswer(answer: unknown): NormalizedAnswer {
  if (answer == null) {
    return [];
  }
  if (Array.isArray(answer)) {
    return answer.map((entry) => String(entry)).filter((entry) => entry.length > 0);
  }
  const text = String(answer);
  return text.length > 0 ? [text] : [];
}

/**
 * Question-kind contract (data-driven, no per-question logic in UI):
 * - pick-one: options[0] is the correct choice; exactly one submitted value.
 * - pick-many: submitted set must equal `answers` (the correct subset of options), or the full
 *   options set when `answers` is omitted. Options outside `answers` are distractors.
 * - sequence: submitted order must equal options order.
 * - match: options are canonical pairs "left=right"; submitted pairs are
 *   orientation-independent ("left=right" or "right=left").
 * - open: any non-empty submission is accepted and flagged manual (no AI/NL scoring).
 */
export function evaluateAnswer(
  question: QuestionDefinition,
  submittedAnswer: unknown,
): AnswerEvaluation {
  const expected = normalizeAnswer(question.options ?? []);
  const given = normalizeAnswer(submittedAnswer);

  switch (question.kind) {
    case 'pick-one':
      return { correct: given.length === 1 && given[0] === expected[0] };
    case 'pick-many':
      return {
        correct: sameSet(given, normalizeAnswer(question.answers ?? question.options ?? [])),
      };
    case 'sequence':
      return { correct: sameOrder(given, expected) };
    case 'match':
      return { correct: samePairs(given, expected) };
    case 'open':
      return { correct: given.length > 0, manual: true };
  }
}

function sameSet(left: string[], right: string[]): boolean {
  const leftSet = new Set(left);
  const rightSet = new Set(right);
  return leftSet.size === rightSet.size && [...leftSet].every((entry) => rightSet.has(entry));
}

function sameOrder(left: string[], right: string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  return left.every((entry, index) => entry === right[index]);
}

function samePairs(left: string[], right: string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  const canonical = (pair: string): string => {
    const [a, b] = pair.split('=');
    if (b === undefined) {
      return pair;
    }
    return a < b ? `${a}=${b}` : `${b}=${a}`;
  };
  const expectedSet = new Set(right.map(canonical));
  return (
    left.length === expectedSet.size && left.every((entry) => expectedSet.has(canonical(entry)))
  );
}
