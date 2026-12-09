import {
  QUESTION_KINDS,
  type QuestionAnimation,
  type QuestionDefinition,
  type QuestionKind,
} from '@/data/model/content';
import { validateAnimation } from '@/data/model/validate';
import {
  MAX_DIFFICULTY,
  MAX_OPTION_LENGTH,
  MAX_PROMPT_LENGTH,
  MIN_DIFFICULTY,
  MIN_PROMPT_LENGTH,
  OPTION_COUNTS,
  SUPPORTED_AGE_BANDS,
  type GenerationRequest,
  type RejectedQuestion,
  type RejectionReason,
} from '@/content/generation/types';

export interface ValidationContext {
  request: GenerationRequest;
  /** Game ids present in the pack being authored into. */
  knownGameIds: string[];
  /** Highest level order in the pack; a level beyond it is out of range. */
  maxLevelOrder: number;
}

interface Outcome {
  reasons: RejectionReason[];
  detail?: string | number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function add(reasons: RejectionReason[], reason: RejectionReason, detail?: string | number) {
  reasons.push(reason);
  return detail;
}

function validateShape(raw: unknown, context: ValidationContext, seenIds: Set<string>): Outcome {
  const reasons: RejectionReason[] = [];
  if (!isRecord(raw)) {
    return { reasons: ['invalid_type'], detail: 'question must be an object' };
  }

  for (const field of ['id', 'kind', 'prompt'] as const) {
    if (raw[field] === undefined || raw[field] === null) {
      add(reasons, 'missing_field', field);
    }
  }

  if (raw.id !== undefined && !isNonEmptyString(raw.id)) {
    add(reasons, 'empty_string', 'id');
  }
  if (typeof raw.id === 'string' && raw.id.trim().length > 0 && seenIds.has(raw.id)) {
    add(reasons, 'duplicate_id', raw.id);
  }

  if (raw.kind !== undefined) {
    if (!isNonEmptyString(raw.kind)) {
      add(reasons, 'empty_string', 'kind');
    } else if (!(QUESTION_KINDS as readonly string[]).includes(raw.kind)) {
      add(reasons, 'unknown_kind', raw.kind);
    }
  }

  if (raw.prompt !== undefined) {
    if (typeof raw.prompt !== 'string') {
      add(reasons, 'invalid_type', 'prompt');
    } else if (raw.prompt.trim().length === 0) {
      add(reasons, 'empty_string', 'prompt');
    } else if (raw.prompt.trim().length < MIN_PROMPT_LENGTH) {
      add(reasons, 'prompt_too_short', raw.prompt);
    } else if (raw.prompt.length > MAX_PROMPT_LENGTH) {
      add(reasons, 'prompt_too_long', raw.prompt.length);
    }
  }

  if (raw.levelOrder !== undefined) {
    const levelOrder = raw.levelOrder;
    if (
      typeof levelOrder !== 'number' ||
      !Number.isInteger(levelOrder) ||
      levelOrder < 1 ||
      levelOrder > context.maxLevelOrder
    ) {
      add(reasons, 'invalid_level', String(levelOrder));
    }
  }

  if (raw.ageBand !== undefined && !isNonEmptyString(raw.ageBand)) {
    add(reasons, 'empty_string', 'ageBand');
  } else if (raw.ageBand !== undefined) {
    if (!(SUPPORTED_AGE_BANDS as readonly string[]).includes(raw.ageBand as string)) {
      add(reasons, 'invalid_age_band', String(raw.ageBand));
    }
  }

  if (raw.difficulty !== undefined) {
    const difficulty = raw.difficulty;
    if (
      typeof difficulty !== 'number' ||
      !Number.isInteger(difficulty) ||
      difficulty < MIN_DIFFICULTY ||
      difficulty > MAX_DIFFICULTY
    ) {
      add(reasons, 'invalid_difficulty', String(difficulty));
    }
  }

  if (raw.hint !== undefined && !isNonEmptyString(raw.hint)) {
    add(reasons, 'empty_string', 'hint');
  }

  if (raw.explanation !== undefined && !isNonEmptyString(raw.explanation)) {
    add(reasons, 'empty_string', 'explanation');
  }

  if (raw.animation !== undefined) {
    const problems = validateAnimation(String(raw.id), raw.animation);
    if (problems.length > 0) {
      add(reasons, 'invalid_animation', problems[0]!.message);
    }
  }

  if (raw.misconceptionTag !== undefined && !isNonEmptyString(raw.misconceptionTag)) {
    add(reasons, 'empty_string', 'misconceptionTag');
  }

  if (raw.gameId !== undefined && !isNonEmptyString(raw.gameId)) {
    add(reasons, 'empty_string', 'gameId');
  } else if (typeof raw.gameId === 'string' && !context.knownGameIds.includes(raw.gameId)) {
    add(reasons, 'unknown_game', raw.gameId);
  }

  return validateOptions(raw, context, reasons);
}

function validateOptions(
  raw: Record<string, unknown>,
  context: ValidationContext,
  reasons: RejectionReason[],
): Outcome {
  const kind = raw.kind as QuestionKind | undefined;
  const bounds = kind ? OPTION_COUNTS[kind] : undefined;
  const options = raw.options;
  const correctAnswer = raw.correctAnswer;

  if (options !== undefined && options !== null) {
    if (!Array.isArray(options)) {
      add(reasons, 'invalid_type', 'options');
      return { reasons };
    }
    if (bounds) {
      if (options.length < bounds.min || options.length > bounds.max) {
        add(reasons, 'option_count_out_of_range', String(options.length));
      }
    }
    const seen = new Set<string>();
    for (const option of options) {
      if (!isNonEmptyString(option)) {
        add(reasons, 'empty_string', 'option');
        continue;
      }
      if (option.length > MAX_OPTION_LENGTH) {
        add(reasons, 'option_too_long', option.slice(0, 40));
      }
      if (seen.has(option)) {
        add(reasons, 'duplicate_option', option);
      }
      seen.add(option);
    }
    if (
      correctAnswer !== undefined &&
      correctAnswer !== null &&
      (!isNonEmptyString(correctAnswer) || !seen.has(correctAnswer))
    ) {
      add(reasons, 'correct_answer_not_in_options', String(correctAnswer));
    }
  } else if (bounds) {
    add(reasons, 'options_required', kind);
  } else if (correctAnswer !== undefined && correctAnswer !== null) {
    // `open` has no options, so a correct answer cannot be checked against anything.
    add(reasons, 'correct_answer_not_in_options', String(correctAnswer));
  }

  if (raw.correctAnswers !== undefined) {
    const list = raw.correctAnswers;
    const optionList = Array.isArray(options) ? (options as unknown[]) : [];
    if (
      kind !== 'pick-many' ||
      !Array.isArray(list) ||
      list.length === 0 ||
      list.length >= optionList.length ||
      !list.every((entry) => typeof entry === 'string' && optionList.includes(entry))
    ) {
      add(reasons, 'correct_answer_not_in_options', 'correctAnswers');
    }
  }

  if (correctAnswer !== undefined && correctAnswer !== null && !isNonEmptyString(correctAnswer)) {
    add(reasons, 'empty_string', 'correctAnswer');
  }

  // The level the question targets must match the level being authored.
  if (typeof raw.levelOrder === 'number' && raw.levelOrder !== context.request.levelOrder) {
    add(reasons, 'invalid_level', `expected ${context.request.levelOrder}`);
  }

  return { reasons };
}

/**
 * Validates one model question. Returns the rejection list; an empty list means the question is
 * usable. Never throws and never repairs a value.
 */
export function validateGeneratedQuestion(
  raw: unknown,
  context: ValidationContext,
  seenIds: Set<string> = new Set(),
): RejectedQuestion | null {
  const outcome = validateShape(raw, context, seenIds);
  if (outcome.reasons.length === 0) {
    if (isRecord(raw) && typeof raw.id === 'string') {
      seenIds.add(raw.id);
    }
    return null;
  }
  const id =
    isRecord(raw) && typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id
      : `#${seenIds.size + 1}`;
  return {
    id,
    reasons: outcome.reasons,
    ...(outcome.detail !== undefined ? { detail: String(outcome.detail) } : {}),
  };
}

/** Validates a whole batch, reporting every rejected question. */
export function validateGeneratedBatch(
  questions: unknown[],
  context: ValidationContext,
): { accepted: Record<string, unknown>[]; rejected: RejectedQuestion[] } {
  const seenIds = new Set<string>();
  const accepted: Record<string, unknown>[] = [];
  const rejected: RejectedQuestion[] = [];
  for (const question of questions) {
    const rejection = validateGeneratedQuestion(question, context, seenIds);
    if (rejection) {
      rejected.push(rejection);
    } else if (isRecord(question)) {
      accepted.push(question);
    }
  }
  return { accepted, rejected };
}

/**
 * The engine encodes the answer inside `options` (see `evaluateAnswer` in `@/game/rules`), so a
 * model-supplied `correctAnswer` has to be translated into that ordering or the published question
 * would mark the wrong option as correct:
 * - `pick-one`  — the correct option must be first; display shuffles options, so this is invisible
 * - `pick-many` — the option set is the answer, order is irrelevant
 * - `sequence`  — the option order is the answer, so it is preserved exactly
 * - `match`     — the option pairs are the answer, so they are preserved exactly
 */
function encodeAnswerInOptions(
  kind: QuestionKind,
  options: string[] | undefined,
  correctAnswer: unknown,
): string[] | undefined {
  if (!options || options.length === 0) {
    return options;
  }
  if (kind !== 'pick-one') {
    return options;
  }
  const wanted = Array.isArray(correctAnswer) ? correctAnswer[0] : correctAnswer;
  if (typeof wanted !== 'string') {
    return options;
  }
  const index = options.indexOf(wanted);
  if (index <= 0) {
    return options;
  }
  return [wanted, ...options.slice(0, index), ...options.slice(index + 1)];
}

/**
 * Converts accepted model output into real `QuestionDefinition` entries, filling in the level and
 * game the request targeted. The result is what `content:generate` writes as a pack fragment.
 */
export function toQuestionFragments(
  accepted: Record<string, unknown>[],
  request: GenerationRequest,
  options: { order: number; levelId: string }[],
): QuestionDefinition[] {
  return accepted.map((question, index) => {
    const position = options[index] ?? {
      order: index + 1,
      levelId: `level-${request.gameId}-${request.levelOrder}`,
    };
    const kind = question.kind as QuestionKind;
    const rawOptions = Array.isArray(question.options)
      ? question.options.filter((option): option is string => typeof option === 'string')
      : undefined;
    return {
      id: String(question.id),
      gameId: request.gameId,
      levelId: position.levelId,
      order: position.order,
      kind,
      prompt: String(question.prompt),
      ...(rawOptions && rawOptions.length > 0
        ? { options: encodeAnswerInOptions(kind, rawOptions, question.correctAnswer) }
        : {}),
      ...(typeof question.hint === 'string' && question.hint.trim().length > 0
        ? { hint: question.hint }
        : {}),
      ...(typeof question.explanation === 'string' && question.explanation.trim().length > 0
        ? { explanation: question.explanation }
        : {}),
      ...(kind === 'pick-many' && Array.isArray(question.correctAnswers)
        ? { answers: question.correctAnswers.filter((a): a is string => typeof a === 'string') }
        : {}),
      ...(question.animation !== undefined
        ? { visual: { animation: question.animation as QuestionAnimation } }
        : {}),
      ...(typeof question.misconceptionTag === 'string' &&
      question.misconceptionTag.trim().length > 0
        ? { misconceptionTags: [question.misconceptionTag] }
        : {}),
    };
  });
}
