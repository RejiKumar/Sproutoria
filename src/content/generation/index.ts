import { callGemini, DEFAULT_GEMINI_MODEL, type CallOptions } from '@/content/generation/gemini';
import { assertRequestIsBounded } from '@/content/generation/prompt';
import { type GenerationRequest, type GenerationResult } from '@/content/generation/types';
import {
  toQuestionFragments,
  validateGeneratedBatch,
  type ValidationContext,
} from '@/content/generation/validate';
import type { QuestionDefinition } from '@/data/model/content';

export * from '@/content/generation/types';
export { callGemini, DEFAULT_GEMINI_MODEL, GEMINI_API_BASE } from '@/content/generation/gemini';
export { buildPrompt, assertRequestIsBounded } from '@/content/generation/prompt';
export { GENERATION_RESPONSE_SCHEMA } from '@/content/generation/schema';
export {
  toQuestionFragments,
  validateGeneratedBatch,
  validateGeneratedQuestion,
  type ValidationContext,
} from '@/content/generation/validate';

export interface GenerateQuestionsOptions {
  context: Omit<ValidationContext, 'request'>;
  call?: CallOptions;
}

/**
 * Builds the request, calls the model once, parses the JSON, and validates every question. Any
 * failure or any rejected question yields `ok: false`; a partially-valid batch is never reported
 * as a success, and nothing is written for the caller to publish.
 */
export async function generateQuestions(
  request: GenerationRequest,
  options: GenerateQuestionsOptions,
): Promise<GenerationResult> {
  try {
    assertRequestIsBounded(request);
  } catch (error) {
    return {
      ok: false,
      rejected: [],
      failure: {
        code: 'count_out_of_range',
        message: (error as Error).message,
      },
    };
  }

  const context: ValidationContext = { request, ...options.context };
  const callOptions = options.call;
  if (!callOptions || !callOptions.apiKey) {
    return {
      ok: false,
      rejected: [],
      failure: {
        code: 'missing_api_key',
        message:
          'GEMINI_API_KEY is not set. Copy .env.example to .env and add your key, then retry.',
      },
    };
  }

  const call = await callGemini(request, callOptions);
  if (!call.ok) {
    return { ok: false, rejected: [], failure: { code: call.code, message: call.message } };
  }

  const parsed = parseJson(call.text);
  if (parsed === null) {
    return {
      ok: false,
      rejected: [],
      failure: {
        code: 'invalid_json',
        message: 'The model response was not valid JSON.',
      },
    };
  }

  const questions = extractQuestions(parsed);
  if (questions === null) {
    return {
      ok: false,
      rejected: [],
      failure: {
        code: 'invalid_json',
        message: 'The model response did not contain a questions array.',
      },
    };
  }

  const { accepted, rejected } = validateGeneratedBatch(questions, context);
  if (rejected.length > 0) {
    return { ok: false, rejected, failure: null };
  }

  return { ok: true, questions: accepted, model: call.model || DEFAULT_GEMINI_MODEL };
}

/** Accepts `{ questions: [...] }` (the schema shape) or a bare array. */
export function extractQuestions(parsed: unknown): unknown[] | null {
  if (Array.isArray(parsed)) {
    return parsed;
  }
  if (typeof parsed === 'object' && parsed !== null) {
    const questions = (parsed as { questions?: unknown }).questions;
    if (Array.isArray(questions)) {
      return questions;
    }
  }
  return null;
}

/** Tolerant JSON parse: strips a code fence if the model added one anyway. */
export function parseJson(text: string): Record<string, unknown> | unknown[] | null {
  const attempt = (input: string): unknown => {
    try {
      return JSON.parse(input);
    } catch {
      return undefined;
    }
  };

  const direct = attempt(text);
  if (direct !== undefined) {
    return direct as Record<string, unknown> | unknown[] | null;
  }
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  if (fenced?.[1]) {
    const inner = attempt(fenced[1].trim());
    if (inner !== undefined) {
      return inner as Record<string, unknown> | unknown[] | null;
    }
  }
  return null;
}

export interface FragmentOptions {
  /** The level the generated questions belong to. */
  levelId: string;
  /** Order of the first question inside the level. */
  startOrder?: number;
}

/** Converts accepted model output into content-pack question fragments. */
export function fragmentsFromAccepted(
  accepted: Record<string, unknown>[],
  request: GenerationRequest,
  options: FragmentOptions,
): QuestionDefinition[] {
  const startOrder = options.startOrder ?? 1;
  return toQuestionFragments(
    accepted,
    request,
    accepted.map((_, index) => ({
      order: startOrder + index,
      levelId: options.levelId,
    })),
  );
}
