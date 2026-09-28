import { GENERATION_RESPONSE_SCHEMA } from '@/content/generation/schema';
import { assertRequestIsBounded, buildPrompt } from '@/content/generation/prompt';
import type { GenerationFailureCode, GenerationRequest } from '@/content/generation/types';

/**
 * Thin client for the Gemini `generateContent` REST API. This is the only place a network call to
 * Google is made, and it is only ever reached from the Node authoring CLI — never from the app.
 */

export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

/**
 * Lightweight, cost-conscious model with structured-output support. Override with `GEMINI_MODEL`
 * so the fleet can move without a code change.
 */
export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash-lite';

export const GENERATION_TEMPERATURE = 0.7;

export type FetchLike = (
  input: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body: string;
    signal?: AbortSignal;
  },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export interface CallOptions {
  apiKey: string;
  model?: string;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
}

export type CallResult =
  | { ok: true; text: string; model: string }
  | { ok: false; code: GenerationFailureCode; message: string };

function failure(code: GenerationFailureCode, message: string): CallResult {
  return { ok: false, code, message };
}

function errorMessage(body: unknown, fallback: string): string {
  if (typeof body === 'object' && body !== null) {
    const error = (body as { error?: { message?: unknown } }).error;
    if (error && typeof error.message === 'string' && error.message.length > 0) {
      return error.message;
    }
  }
  return fallback;
}

/** Extracts the first candidate's text and reports an empty or safety-blocked response. */
export function readCandidateText(body: unknown): CallResult {
  if (typeof body !== 'object' || body === null) {
    return failure('empty_response', 'The API returned an unreadable response body.');
  }
  const response = body as {
    promptFeedback?: { blockReason?: string };
    candidates?: {
      finishReason?: string;
      content?: { parts?: { text?: string }[] };
    }[];
  };

  const blockReason = response.promptFeedback?.blockReason;
  if (blockReason) {
    return failure('safety_blocked', `The request was blocked (${blockReason}).`);
  }

  const candidate = response.candidates?.[0];
  if (!candidate) {
    return failure('empty_response', 'The API returned no candidates.');
  }
  if (candidate.finishReason === 'SAFETY' || candidate.finishReason === 'PROHIBITED_CONTENT') {
    return failure('safety_blocked', `The response was blocked (${candidate.finishReason}).`);
  }

  const text = (candidate.content?.parts ?? [])
    .map((part) => (typeof part.text === 'string' ? part.text : ''))
    .join('')
    .trim();
  if (text.length === 0) {
    return failure('empty_response', 'The API returned an empty response.');
  }
  return { ok: true, text, model: '' };
}

/** Maps an HTTP status to a typed failure. */
export function failureForStatus(status: number, body: unknown): CallResult {
  if (status === 400 || status === 401 || status === 403) {
    return failure(
      'invalid_api_key',
      errorMessage(body, `The API rejected the request (HTTP ${status}). Check GEMINI_API_KEY.`),
    );
  }
  if (status === 429) {
    return failure(
      'rate_limited',
      errorMessage(body, 'Rate limited or out of quota (HTTP 429). Try again later.'),
    );
  }
  if (status >= 500) {
    return failure('api_error', errorMessage(body, `The API failed (HTTP ${status}).`));
  }
  return failure('api_error', errorMessage(body, `The API returned HTTP ${status}.`));
}

/** Builds the exact request body. Contains the prompts and generation config and nothing else. */
export function buildRequestBody(
  systemInstruction: string,
  userPrompt: string,
): Record<string, unknown> {
  return {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature: GENERATION_TEMPERATURE,
      responseMimeType: 'application/json',
      responseSchema: GENERATION_RESPONSE_SCHEMA,
    },
  };
}

/**
 * Calls `generateContent` once. There is no automatic retry: a rate limit or transport error is
 * surfaced to the caller so a partial batch is never mistaken for a success.
 */
export async function callGemini(
  request: GenerationRequest,
  options: CallOptions,
): Promise<CallResult> {
  assertRequestIsBounded(request);

  const model = options.model ?? DEFAULT_GEMINI_MODEL;
  const { systemInstruction, userPrompt } = buildPrompt(request);
  const body = buildRequestBody(systemInstruction, userPrompt);
  const doFetch: FetchLike = options.fetchImpl ?? ((input, init) => fetch(input, init) as never);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 60_000);

  try {
    const response = await doFetch(`${GEMINI_API_BASE}/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': options.apiKey,
      },
      body: JSON.stringify(body),
      // The signal is what actually makes the timeout effective: without it the abort above would
      // never reach the request and a hung connection would block the CLI indefinitely.
      signal: controller.signal,
    });
    const parsed = await response.json().catch(() => null);
    if (!response.ok) {
      return failureForStatus(response.status, parsed);
    }
    const result = readCandidateText(parsed);
    return result.ok ? { ...result, model } : result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('abort') || message.includes('timeout')) {
      return failure('network_error', `The request timed out: ${message}`);
    }
    return failure('network_error', `Could not reach the Gemini API: ${message}`);
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
