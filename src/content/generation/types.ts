import type { QuestionKind } from '@/data/model/content';

/**
 * Types for the Gemini authoring tool. Nothing in this module is imported by the app; see
 * `src/content/generation/index.ts` and the tests that assert the import graph stays clean.
 */

export const SUPPORTED_AGE_BANDS = ['early', 'middle', 'later'] as const;
export type GenerationAgeBand = (typeof SUPPORTED_AGE_BANDS)[number];

/** Hard ceiling on one request, so a single call can never become unbounded. */
export const MAX_QUESTIONS_PER_REQUEST = 20;

export const MIN_PROMPT_LENGTH = 3;
export const MAX_PROMPT_LENGTH = 200;
export const MAX_OPTION_LENGTH = 120;
export const MIN_DIFFICULTY = 1;
export const MAX_DIFFICULTY = 5;

/** Option counts required by the question kinds that present options. */
export const OPTION_COUNTS: Partial<Record<QuestionKind, { min: number; max: number }>> = {
  'pick-one': { min: 2, max: 6 },
  'pick-many': { min: 2, max: 6 },
  sequence: { min: 2, max: 6 },
  match: { min: 2, max: 6 },
};

/**
 * Authoring parameters only. There is deliberately no field for a child nickname, child id,
 * progress, analytics, or device identifier, so personal data cannot enter a request even by
 * mistake at a call site.
 */
export interface GenerationRequest {
  skill: string;
  gameId: string;
  gameName: string;
  ageBand: GenerationAgeBand;
  difficulty: number;
  levelOrder: number;
  kind: QuestionKind;
  count: number;
}

/** Rejection reasons, reported per question. Validation never throws and never repairs. */
export type RejectionReason =
  | 'invalid_json'
  | 'missing_field'
  | 'invalid_type'
  | 'unknown_kind'
  | 'unknown_game'
  | 'invalid_level'
  | 'invalid_age_band'
  | 'invalid_difficulty'
  | 'invalid_animation'
  | 'empty_string'
  | 'prompt_too_short'
  | 'prompt_too_long'
  | 'option_too_long'
  | 'options_required'
  | 'option_count_out_of_range'
  | 'duplicate_option'
  | 'correct_answer_not_in_options'
  | 'duplicate_id';

export interface RejectedQuestion {
  /** Model-provided id when present, otherwise a positional fallback like `#2`. */
  id: string;
  reasons: RejectionReason[];
  detail?: string;
}

export type GenerationFailureCode =
  | 'missing_api_key'
  | 'invalid_api_key'
  | 'rate_limited'
  | 'api_error'
  | 'network_error'
  | 'empty_response'
  | 'safety_blocked'
  | 'invalid_json'
  | 'count_out_of_range';

export interface GenerationOk {
  ok: true;
  questions: Record<string, unknown>[];
  model: string;
}

export interface GenerationFailed {
  ok: false;
  /** Per-question rejections when the model responded but the content is unusable. */
  rejected: RejectedQuestion[];
  /** Set when the call itself failed; empty when the response parsed but the questions did not. */
  failure: { code: GenerationFailureCode; message: string } | null;
}

export type GenerationResult = GenerationOk | GenerationFailed;

export function isOk(result: GenerationResult): result is GenerationOk {
  return result.ok;
}
