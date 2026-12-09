import {
  MAX_ANIMATION_ITEMS,
  QUESTION_ANIMATION_KINDS,
  QUESTION_KINDS,
} from '@/data/model/content';
import { brand } from '@/theme/brand';

/**
 * The structured-output schema sent as `generationConfig.responseSchema`. Using the schema (not
 * prose instructions) is what makes the response parseable: the model returns this shape directly,
 * with no markdown fences or commentary to strip.
 */
export const GENERATION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Stable unique question id, kebab-case.' },
          kind: {
            type: 'string',
            enum: [...QUESTION_KINDS],
            description: `One of the existing ${brand.name} question kinds.`,
          },
          prompt: { type: 'string', description: 'The question text shown to the child.' },
          options: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Answer options. Omit entirely for the "open" kind; otherwise 2 to 6 short options.',
          },
          correctAnswer: {
            type: 'string',
            description:
              'The correct option, copied exactly from options. Omit only for the "open" kind.',
          },
          correctAnswers: {
            type: 'array',
            items: { type: 'string' },
            description:
              'pick-many only: every correct option, copied exactly from options. Include at least one wrong option in options that is NOT listed here, or the question is trivial.',
          },
          hint: {
            type: 'string',
            description: 'Optional short parent hint. Omit when not useful.',
          },
          explanation: {
            type: 'string',
            description:
              'Optional short, child-facing explanation of the reasoning behind the correct answer. Authored here so the app can show it after a correct answer without generating anything at runtime.',
          },
          animation: {
            type: 'object',
            description:
              'Optional animated scene shown above the question. Pick the template that shows the situation WITHOUT revealing the answer for pattern questions. pop-in: `count` objects appear one by one (counting, adding). fly-away: `count` objects with `away` of them leaving (taking away). pulse-sequence: the `sequence` emoji light up in order (patterns). bounce: one lively emoji.',
            properties: {
              kind: { type: 'string', enum: [...QUESTION_ANIMATION_KINDS] },
              emoji: { type: 'string', description: 'One child-friendly emoji for the object.' },
              count: {
                type: 'integer',
                description: `Objects drawn, 1 to ${MAX_ANIMATION_ITEMS}.`,
              },
              away: {
                type: 'integer',
                description: 'fly-away only: how many leave; never more than count.',
              },
              sequence: {
                type: 'array',
                items: { type: 'string' },
                description: `pulse-sequence only: 2 to ${MAX_ANIMATION_ITEMS} emoji in order.`,
              },
            },
            required: ['kind', 'emoji'],
          },
          misconceptionTag: {
            type: 'string',
            description:
              'Optional canonical misconception this question can demonstrate (one short word or phrase). The published pack validates it against the game skill DNA; do not invent a tag the skill does not author.',
          },
        },
        required: ['id', 'kind', 'prompt'],
      },
    },
  },
  required: ['questions'],
} as const;
