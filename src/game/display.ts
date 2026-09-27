import type { QuestionDefinition } from '@/data/model/content';

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRandomizer(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function shuffledCopy<T>(entries: readonly T[], next: () => number): T[] {
  const copy = [...entries];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(next() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

/**
 * Deterministic, seed-stable display order for a question's answer options.
 * The content model keeps the correct answer at options[0] for pick-one (rule
 * contract); this presentation helper permutes the same option strings so the
 * correct answer is not visually pinned first, without touching rule
 * evaluation, which still reads the content-model `options`.
 */
export function displayOptions(question: QuestionDefinition, index: number): string[] {
  const options = question.options ?? [];
  if (question.kind === 'open' || options.length < 2) {
    return [...options];
  }
  return shuffledCopy(options, createRandomizer(hashSeed(`${question.id}:${index}`)));
}

/**
 * Deterministic shuffle used to vary question order between replays. The seed
 * is chosen by the caller (e.g. a per-session timestamp) so sessions differ.
 */
export function shuffleEntries<T>(entries: readonly T[], seed: number): T[] {
  return shuffledCopy(entries, createRandomizer(seed));
}
