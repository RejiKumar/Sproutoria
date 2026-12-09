import { QUESTION_KINDS } from '@/data/model/content';
import { brand } from '@/theme/brand';
import {
  MAX_DIFFICULTY,
  MAX_QUESTIONS_PER_REQUEST,
  MIN_DIFFICULTY,
  OPTION_COUNTS,
  type GenerationRequest,
} from '@/content/generation/types';

/**
 * The structured-output schema lives in `./schema`. This module builds the two prompt halves; the
 * JSON response shape itself is constrained by `responseSchema`, not by prose.
 */

const SYSTEM_INSTRUCTION = [
  `You author educational questions for ${brand.name}, a gentle learning game for young children.`,
  'You return only data matching the provided JSON schema. No markdown, no code fences, no prose.',
  `Every question must use one of these kinds: ${QUESTION_KINDS.join(', ')}.`,
  'For kinds that present options, supply 2 to 6 short, distinct options and set correctAnswer to',
  'one of those options copied exactly. For the "open" kind, omit options and correctAnswer.',
  'Prompts are one short friendly sentence. Options are short noun phrases, never sentences.',
  'Use vocabulary and numerals appropriate to the requested age band and difficulty.',
  'Whenever a question is about counting, adding, taking away, or a repeating pattern, include an animation so the child can see the situation move. Never put the answer in the animation of a pattern question.',
  'Animation emoji must be old, widely supported ones (Unicode 11 or earlier, such as fruit, animals, hearts, stars and simple shapes); never newer emoji, because older phones draw them as blanks.',
  'For pick-many, put the right choices in correctAnswers and add at least one wrong choice to options, so the child has to decide.',
  'Never reference real names, personal details, brands, or anything frightening to a child.',
].join(' ');

function difficultyLabel(difficulty: number): string {
  if (difficulty <= MIN_DIFFICULTY) return 'very gentle';
  if (difficulty <= 2) return 'gentle';
  if (difficulty === 3) return 'moderate';
  if (difficulty === 4) return 'stretch';
  return 'challenge';
}

/**
 * Builds the request. Only `request` fields are interpolated — there is no template slot for child
 * or device data, so a caller cannot leak one by passing extra properties.
 */
export function buildPrompt(request: GenerationRequest): {
  systemInstruction: string;
  userPrompt: string;
} {
  const kind = request.kind;
  const optionsHint = OPTION_COUNTS[kind]
    ? `Provide between ${OPTION_COUNTS[kind]?.min} and ${OPTION_COUNTS[kind]?.max} options.`
    : 'Do not include options or a correct answer.';
  const userPrompt = [
    `Game: ${request.gameName} (${request.gameId})`,
    `Skill focus: ${request.skill}`,
    `Age band: ${request.ageBand}`,
    `Difficulty: ${request.difficulty} of ${MAX_DIFFICULTY} (${difficultyLabel(request.difficulty)})`,
    `Level: ${request.levelOrder}`,
    `Question kind: ${kind}`,
    optionsHint,
    `Write exactly ${request.count} distinct question(s) for this one level.`,
    `Return question ids prefixed "q-${request.gameId}-${request.levelOrder}-".`,
  ].join('\n');
  return { systemInstruction: SYSTEM_INSTRUCTION, userPrompt };
}

/** Refuses a request above the ceiling before any network call happens. */
export function assertRequestIsBounded(request: GenerationRequest): void {
  if (!Number.isInteger(request.count) || request.count < 1) {
    throw new Error(`count must be a positive integer, received ${String(request.count)}.`);
  }
  if (request.count > MAX_QUESTIONS_PER_REQUEST) {
    throw new Error(
      `count must be at most ${MAX_QUESTIONS_PER_REQUEST}, received ${request.count}.`,
    );
  }
  if (
    !Number.isInteger(request.difficulty) ||
    request.difficulty < MIN_DIFFICULTY ||
    request.difficulty > MAX_DIFFICULTY
  ) {
    throw new Error(
      `difficulty must be an integer between ${MIN_DIFFICULTY} and ${MAX_DIFFICULTY}.`,
    );
  }
}
