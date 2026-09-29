/**
 * Teach Sprout's prompt sequences are fixed and authored here in code — never generated at runtime,
 * never fetched, never built by a model. Each step is a heading plus a simple instruction the child
 * carries out by talking and showing, and the app records only the sequence id on completion. The
 * child's own words never leave the conversation, because they are never captured in the first place.
 */
export interface TeachPromptSet {
  id: string;
  title: string;
  /** One-line why-this matters framing shown under the title. */
  framing: string;
  steps: TeachStep[];
}

export interface TeachStep {
  heading: string;
  instruction: string;
}

export const TEACH_PROMPT_SETS: readonly TeachPromptSet[] = [
  {
    id: 'count-together',
    title: 'Teach counting',
    framing: 'Teaching something to someone is the best way to find out you really know it.',
    steps: [
      {
        heading: 'Count out loud',
        instruction: 'Count the fingers on one hand out loud to a grown-up. Point at each one.',
      },
      {
        heading: 'Show three',
        instruction: 'Find three things nearby and count them slowly, one by one.',
      },
      {
        heading: 'Hide and find',
        instruction:
          'Ask your grown-up to hide four things in a row, then count them as you find each one.',
      },
      {
        heading: 'Teach it',
        instruction:
          'Explain in your own words what counting does. Let them ask you one question and answer it.',
      },
    ],
  },
];
