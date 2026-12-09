import { describe, expect, it } from '@jest/globals';

import {
  buildRequestBody,
  callGemini,
  DEFAULT_GEMINI_MODEL,
  failureForStatus,
  GEMINI_API_BASE,
  readCandidateText,
  type CallOptions,
  type FetchLike,
} from '@/content/generation/gemini';
import { assertRequestIsBounded, buildPrompt } from '@/content/generation/prompt';
import { GENERATION_RESPONSE_SCHEMA } from '@/content/generation/schema';
import { MAX_QUESTIONS_PER_REQUEST, type GenerationRequest } from '@/content/generation/types';

const request: GenerationRequest = {
  skill: 'numeracy',
  gameId: 'game-count',
  gameName: 'Counting',
  ageBand: 'early',
  difficulty: 1,
  levelOrder: 1,
  kind: 'pick-one',
  count: 2,
};

interface Recorded {
  url: string;
  init: Parameters<FetchLike>[1];
}

/** A fetch double that records the call and replays a canned response. */
function fakeFetch(response: { ok?: boolean; status?: number; body: unknown }): {
  fetchImpl: FetchLike;
  calls: Recorded[];
} {
  const calls: Recorded[] = [];
  const fetchImpl: FetchLike = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: response.ok ?? true,
      status: response.status ?? 200,
      json: async () => response.body,
    };
  };
  return { fetchImpl, calls };
}

function textResponse(text: string) {
  return { body: { candidates: [{ content: { parts: [{ text }] } }] } };
}

function options(fetchImpl: FetchLike, overrides: Partial<CallOptions> = {}): CallOptions {
  return { apiKey: 'test-key', fetchImpl, ...overrides };
}

describe('buildRequestBody', () => {
  const { systemInstruction, userPrompt } = buildPrompt(request);
  const body = buildRequestBody(systemInstruction, userPrompt);

  it('asks for strict JSON with the generation schema', () => {
    const config = body.generationConfig as Record<string, unknown>;
    expect(config.responseMimeType).toBe('application/json');
    expect(config.responseSchema).toBe(GENERATION_RESPONSE_SCHEMA);
    expect(typeof config.temperature).toBe('number');
  });

  it('sends exactly one user turn plus the system instruction', () => {
    expect(body.systemInstruction).toEqual({ parts: [{ text: systemInstruction }] });
    expect(body.contents).toEqual([{ role: 'user', parts: [{ text: userPrompt }] }]);
  });

  it('carries only authoring parameters, never a child id or progress', () => {
    const serialised = JSON.stringify(body);
    expect(serialised).not.toMatch(/childId|childName|nickname|progress|deviceId|analytics/i);
  });
});

describe('buildPrompt', () => {
  it('includes the authoring parameters in the user prompt', () => {
    const { userPrompt } = buildPrompt(request);
    expect(userPrompt).toContain('numeracy');
    expect(userPrompt).toContain('game-count');
    expect(userPrompt).toContain('early');
    expect(userPrompt).toContain(String(request.count));
  });

  it('never asks for or repeats a child identity', () => {
    const { systemInstruction, userPrompt } = buildPrompt(request);
    expect(`${systemInstruction}${userPrompt}`.toLowerCase()).not.toMatch(
      /child('s)? name|nickname|what is the child/,
    );
  });

  it('is pure formatting: bounds are enforced by assertRequestIsBounded, not by buildPrompt', () => {
    // `buildPrompt` only formats. The guard is a separate, explicitly called function so the check
    // cannot be bypassed by reformatting the request.
    const { userPrompt } = buildPrompt({ ...request, count: MAX_QUESTIONS_PER_REQUEST + 1 });
    expect(userPrompt).toContain(String(MAX_QUESTIONS_PER_REQUEST + 1));
    expect(() =>
      assertRequestIsBounded({ ...request, count: MAX_QUESTIONS_PER_REQUEST + 1 }),
    ).toThrow();
    expect(() => assertRequestIsBounded({ ...request, count: 0 })).toThrow();
    expect(() => assertRequestIsBounded(request)).not.toThrow();
  });
});

describe('readCandidateText', () => {
  it('joins the parts of the first candidate', () => {
    const result = readCandidateText({
      candidates: [{ content: { parts: [{ text: '{"questions":' }, { text: '[]}' }] } }],
    });
    expect(result).toEqual({ ok: true, text: '{"questions":[]}', model: '' });
  });

  it('reports a prompt-level block as safety_blocked', () => {
    const result = readCandidateText({ promptFeedback: { blockReason: 'SAFETY' } });
    expect(result).toEqual({
      ok: false,
      code: 'safety_blocked',
      message: 'The request was blocked (SAFETY).',
    });
  });

  it('reports a candidate-level block as safety_blocked', () => {
    for (const finishReason of ['SAFETY', 'PROHIBITED_CONTENT']) {
      const result = readCandidateText({ candidates: [{ finishReason }] });
      expect(result).toMatchObject({ ok: false, code: 'safety_blocked' });
    }
  });

  it('reports an empty or unreadable response without throwing', () => {
    expect(readCandidateText(null)).toMatchObject({ code: 'empty_response' });
    expect(readCandidateText({})).toMatchObject({ code: 'empty_response' });
    expect(readCandidateText({ candidates: [{ content: { parts: [] } }] })).toMatchObject({
      code: 'empty_response',
    });
  });
});

describe('failureForStatus', () => {
  it('treats 400, 401, and 403 as an invalid key', () => {
    for (const status of [400, 401, 403]) {
      expect(failureForStatus(status, null)).toMatchObject({ code: 'invalid_api_key' });
    }
  });

  it('treats 429 as rate_limited and surfaces the API message', () => {
    expect(
      failureForStatus(429, { error: { message: 'Quota exceeded for this project.' } }),
    ).toEqual({ ok: false, code: 'rate_limited', message: 'Quota exceeded for this project.' });
  });

  it('treats 5xx as an api_error', () => {
    expect(failureForStatus(500, null)).toMatchObject({ code: 'api_error' });
    expect(failureForStatus(503, null)).toMatchObject({ code: 'api_error' });
  });

  it('falls back to a readable message when the body has none', () => {
    expect(failureForStatus(418, null)).toMatchObject({
      code: 'api_error',
      message: 'The API returned HTTP 418.',
    });
  });
});

describe('callGemini', () => {
  it('posts to the documented endpoint with the key in the header only', async () => {
    const { fetchImpl, calls } = fakeFetch(textResponse('{"questions":[]}'));
    await callGemini(request, options(fetchImpl));
    expect(calls).toHaveLength(1);
    const [{ url, init }] = calls;
    expect(url).toBe(`${GEMINI_API_BASE}/${DEFAULT_GEMINI_MODEL}:generateContent`);
    expect(init.method).toBe('POST');
    expect(init.headers['x-goog-api-key']).toBe('test-key');
    // The key must not be leaked into the URL or the body.
    expect(url).not.toContain('test-key');
    expect(init.body).not.toContain('test-key');
  });

  it('honours a model override', async () => {
    const { fetchImpl, calls } = fakeFetch(textResponse('{"questions":[]}'));
    const result = await callGemini(request, options(fetchImpl, { model: 'gemini-2.5-flash' }));
    expect(calls[0].url).toContain('/gemini-2.5-flash:generateContent');
    expect(result).toMatchObject({ ok: true, model: 'gemini-2.5-flash' });
  });

  it('passes an abort signal so the timeout can actually fire', async () => {
    const { fetchImpl, calls } = fakeFetch(textResponse('{}'));
    await callGemini(request, options(fetchImpl, { timeoutMs: 1000 }));
    expect(calls[0].init.signal).toBeInstanceOf(AbortSignal);
  });

  it('maps an HTTP error status to a typed failure', async () => {
    const { fetchImpl } = fakeFetch({
      ok: false,
      status: 429,
      body: { error: { message: 'slow down' } },
    });
    expect(await callGemini(request, options(fetchImpl))).toEqual({
      ok: false,
      code: 'rate_limited',
      message: 'slow down',
    });
  });

  it('turns a transport error into network_error instead of throwing', async () => {
    const fetchImpl: FetchLike = async () => {
      throw new Error('connect ECONNREFUSED');
    };
    expect(await callGemini(request, options(fetchImpl))).toMatchObject({
      ok: false,
      code: 'network_error',
    });
  });

  it('reports an aborted request as a timeout', async () => {
    const fetchImpl: FetchLike = async () => {
      throw new Error('The operation was aborted');
    };
    expect(await callGemini(request, options(fetchImpl))).toMatchObject({
      ok: false,
      code: 'network_error',
      message: expect.stringContaining('timed out'),
    });
  });

  it('survives an unparseable error body', async () => {
    const fetchImpl: FetchLike = async () => ({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('not json');
      },
    });
    expect(await callGemini(request, options(fetchImpl))).toMatchObject({ code: 'api_error' });
  });

  it('never retries: one call means one request, even on a retryable status', async () => {
    const { fetchImpl, calls } = fakeFetch({ ok: false, status: 503, body: null });
    await callGemini(request, options(fetchImpl));
    expect(calls).toHaveLength(1);
  });

  it('refuses an unbounded count before touching the network', async () => {
    const { fetchImpl, calls } = fakeFetch(textResponse('{}'));
    await expect(
      callGemini({ ...request, count: MAX_QUESTIONS_PER_REQUEST + 1 }, options(fetchImpl)),
    ).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });
});
