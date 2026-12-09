import { describe, expect, it } from '@jest/globals';

import type {
  AdventureDefinition,
  AdventureStageDefinition,
  ContentPack,
  LevelDefinition,
  QuestionDefinition,
} from '@/data/model/content';
import { evaluateAnswer } from '@/game/rules';
import { questionsForLevel } from '@/game/content';
import { resolveRewards } from '@/game/rewards';
import { answerCurrentQuestion, createGameSession, getActiveQuestion } from '@/game/session';
import type { AttemptSummary, QuestionAttempt } from '@/game/types';
import {
  applySessionOutcome,
  hasProcessedSession,
  nextPlayableLevel,
  outcomeFromResult,
} from '@/progression';
import { recommendLevel } from '@/adaptive/recommend';
import { emptyProgression, type ProgressionState } from '@/progression/types';
import { validateContentPack } from '@/data/model/validate';

import {
  adventureStorageKey,
  isPersistedAdventure,
  restoreAdventure,
  toPersistedAdventure,
} from '@/adventure/persistence';
import {
  adventureStageLevel,
  initialAdventureState,
  isAdventureResumable,
  reduceAdventure,
  resolveAdventureRewards,
  type AdventureEvent,
  type AdventureState,
} from '@/adventure/runner';

const questions: QuestionDefinition[] = [
  {
    id: 'q1',
    gameId: 'game-count',
    order: 1,
    kind: 'pick-one',
    prompt: 'How many?',
    options: ['three', 'four'],
  },
  {
    id: 'q2',
    gameId: 'game-count',
    order: 2,
    kind: 'pick-one',
    prompt: 'How many more?',
    options: ['five', 'six'],
  },
  {
    id: 'q3',
    gameId: 'game-pattern',
    order: 1,
    kind: 'sequence',
    prompt: 'What comes next?',
    options: ['red', 'blue', 'green'],
  },
  {
    id: 'q4',
    gameId: 'game-count',
    order: 3,
    kind: 'pick-one',
    prompt: 'How many again?',
    options: ['seven', 'eight'],
  },
];

function level(id: string, gameId: string, order: number, questionIds: string[]): LevelDefinition {
  return { id, gameId, order, questionIds };
}

/** The engine's own attempt-to-summary projection, so the runner can be compared against it. */
function summaryOf(attempt: QuestionAttempt): AttemptSummary {
  return {
    questionId: attempt.question.id,
    correct: attempt.evaluation.correct,
    overtime: attempt.overtime,
  };
}

/**
 * Two games, three count levels and one pattern level. Level 1 is never beaten, so a child who has
 * played levels 1 and 2 but mastered neither is exactly the case where the mastery frontier and the
 * playable level disagree.
 */
const PACK: ContentPack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'adventure-test', locale: 'en' },
  skills: [
    { id: 'skill-numeracy', key: 'numeracy', name: 'Numeracy' },
    { id: 'skill-logic', key: 'logic', name: 'Logic' },
  ],
  worlds: [],
  games: [
    { id: 'game-count', kind: 'monster-count', name: 'Counting', skillIds: ['skill-numeracy'] },
    { id: 'game-pattern', kind: 'pattern-builder', name: 'Patterns', skillIds: ['skill-logic'] },
  ],
  levels: [
    // Two questions, so "still awaiting an answer" is distinguishable from "stage finished".
    level('count-level-1', 'game-count', 1, ['q1', 'q2']),
    level('count-level-2', 'game-count', 2, ['q4']),
    level('count-level-3', 'game-count', 3, []),
    level('pattern-level-1', 'game-pattern', 1, ['q3']),
  ],
  questions,
  rewards: [
    { id: 'reward-badge', kind: 'badge', name: 'Trail Badge' },
    { id: 'reward-coin', kind: 'currency', name: 'Coin', value: 3 },
  ],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
  locations: [{ id: 'loc-village', name: 'Number Village', skillId: 'skill-numeracy' }],
};

const ADVENTURE: AdventureDefinition = {
  id: 'adventure-village',
  title: 'The Wobbly Bridge',
  framing: 'Help the sprout cross the wobbly bridge.',
  stages: [
    { id: 'stage-1', gameId: 'game-count', levelId: 'count-level-1', title: 'Count the planks' },
    {
      id: 'stage-2',
      gameId: 'game-pattern',
      levelId: 'pattern-level-1',
      title: 'Spot the pattern',
      narrative: 'The bridge glows in a pattern.',
    },
  ],
  rewardIds: ['reward-badge'],
  locationId: 'loc-village',
};

/** Deterministic session ids: the reducer never mints one, so a replay can supply its own. */
function sessionIdFor(stageId: string, attempt = 0): string {
  return `${stageId}-session-${attempt}`;
}

function run(
  events: AdventureEvent[],
  from = initialAdventureState(ADVENTURE),
  adventure: AdventureDefinition = ADVENTURE,
  progress: ProgressionState = emptyProgression(),
): AdventureState {
  return events.reduce(
    (state, event) => reduceAdventure(PACK, progress, adventure, state, event),
    from,
  );
}

/** Plays the in-flight stage to completion by answering every question correctly. */
function playStage(state: AdventureState): AdventureState {
  const run = state.current;
  if (!run) {
    throw new Error('no stage in flight');
  }
  const stageId = run.stageId;
  const answers = run.session.questions.map((q) => q.options?.[0] ?? 'x');
  let next = state;
  answers.forEach((answer, index) => {
    next = reduceAdventure(PACK, emptyProgression(), ADVENTURE, next, {
      type: 'submit-answer',
      answer,
      now: 100 + index,
    });
  });
  expect(next.phase).toBe('stage-complete');
  expect(next.stages.at(-1)?.stageId).toBe(stageId);
  return next;
}

function startFirstStage(extra: AdventureEvent[] = []): AdventureState {
  return run([
    { type: 'start', sessionId: sessionIdFor('stage-1'), now: 10 },
    { type: 'begin-questions' },
    ...extra,
  ]);
}

/** Plays every authored stage and closes each one out, leaving the run on the last `stage-complete`. */
function playThroughBothStages(): AdventureState {
  let state = playStage(startFirstStage());
  state = run([{ type: 'advance', sessionId: sessionIdFor('stage-2'), now: 200 }], state);
  state = run([{ type: 'begin-questions' }], state);
  return playStage(state);
}

/** Closes out the finale of a run that has finished every stage. */
function finishFinale(state: AdventureState): AdventureState {
  return run([{ type: 'complete-finale', now: 800 }], run([{ type: 'enter-finale' }], state));
}

describe('the adventure content model', () => {
  it('accepts an adventure whose stages reference pack content', () => {
    const result = validateContentPack({ ...PACK, adventures: [ADVENTURE] });
    expect(result.errors).toEqual([]);
  });

  it('accepts a pack that omits adventures entirely', () => {
    const { adventures: _omitted, ...withoutAdventures } = PACK;
    expect(validateContentPack(withoutAdventures).errors).toEqual([]);
  });

  it('rejects a stage pointing at an unknown game or level', () => {
    const broken = {
      ...PACK,
      adventures: [
        {
          ...ADVENTURE,
          stages: [
            { id: 'bad', gameId: 'game-nope', levelId: 'count-level-1', title: 'Bad game' },
            { id: 'worse', gameId: 'game-count', levelId: 'no-such-level', title: 'Bad level' },
          ],
        },
      ],
    };
    const messages = validateContentPack(broken)
      .errors.map((error) => error.message)
      .join('\n');
    expect(messages).toMatch(/unknown game/);
    expect(messages).toMatch(/unknown level/);
  });

  it('rejects a stage that pairs a game with another game’s level', () => {
    const broken = {
      ...PACK,
      adventures: [
        {
          ...ADVENTURE,
          stages: [
            { id: 'crossed', gameId: 'game-pattern', levelId: 'count-level-1', title: 'Crossed' },
          ],
        },
      ],
    };
    expect(
      validateContentPack(broken)
        .errors.map((e) => e.message)
        .join('\n'),
    ).toMatch(/belongs to game-count/);
  });

  it('rejects a stage that embeds its own questions', () => {
    const broken = {
      ...PACK,
      adventures: [
        {
          ...ADVENTURE,
          stages: [
            {
              id: 'embedded',
              gameId: 'game-count',
              levelId: 'count-level-1',
              title: 'Embedded',
              questionIds: ['q1'],
            },
          ],
        },
      ],
    };
    expect(
      validateContentPack(broken)
        .errors.map((e) => e.message)
        .join('\n'),
    ).toMatch(/not embed its own questions/);
  });

  it('rejects an adventure with no stages, a bad reward, or an unknown location', () => {
    const messages = validateContentPack({
      ...PACK,
      adventures: [
        { ...ADVENTURE, stages: [], rewardIds: ['reward-nope'], locationId: 'loc-nope' },
      ],
    }).errors.map((error) => error.message);
    expect(messages.join('\n')).toMatch(/at least one stage/);
    expect(messages.join('\n')).toMatch(/reward ids that exist/);
    expect(messages.join('\n')).toMatch(/unknown location/);
  });

  it('rejects optional stage fields of the wrong type', () => {
    const messages = validateContentPack({
      ...PACK,
      adventures: [
        {
          ...ADVENTURE,
          stages: [
            {
              id: 'bad-types',
              gameId: 'game-count',
              levelId: 'count-level-1',
              title: 'Bad types',
              narrative: 42,
              useRecommendedLevel: 'yes',
            },
          ],
        },
      ],
    }).errors.map((error) => error.message);
    expect(messages.join('\n')).toMatch(/narrative must be a string/);
    expect(messages.join('\n')).toMatch(/useRecommendedLevel must be a boolean/);
  });

  it('rejects two stages of one adventure sharing an id', () => {
    const messages = validateContentPack({
      ...PACK,
      adventures: [
        {
          ...ADVENTURE,
          stages: [
            { id: 'same', gameId: 'game-count', levelId: 'count-level-1', title: 'One' },
            { id: 'same', gameId: 'game-pattern', levelId: 'pattern-level-1', title: 'Two' },
          ],
        },
      ],
    }).errors.map((error) => error.message);
    expect(messages.join('\n')).toMatch(/declares stage same more than once/);
  });
});

describe('AdventureRunner transitions', () => {
  it('starts in the first stage and shows its question', () => {
    const state = startFirstStage();
    expect(state.phase).toBe('awaiting-answers');
    expect(state.stageIndex).toBe(0);
    expect(state.current?.stageId).toBe('stage-1');
    expect(getActiveQuestion(state.current!.session)?.id).toBe('q1');
  });

  it('stays awaiting-answers between questions in a stage', () => {
    const state = startFirstStage([{ type: 'submit-answer', answer: 'three', now: 20 }]);
    expect(state.phase).toBe('awaiting-answers');
    expect(getActiveQuestion(state.current!.session)?.id).toBe('q2');
  });

  it('advances in authored order to the next stage', () => {
    const afterFirst = playStage(startFirstStage());
    const second = run(
      [{ type: 'advance', sessionId: sessionIdFor('stage-2'), now: 200 }],
      afterFirst,
    );
    expect(second.phase).toBe('stage-start');
    expect(second.stageIndex).toBe(1);
    expect(second.current?.stageId).toBe('stage-2');
  });

  it('plays every stage, then enters the finale and completes with its declared rewards', () => {
    let state = startFirstStage();
    state = playStage(state);
    state = run([{ type: 'advance', sessionId: sessionIdFor('stage-2'), now: 200 }], state);
    expect(state.phase).toBe('stage-start');
    expect(state.current?.stageId).toBe('stage-2');

    // A second stage still has to be answered and closed out before the finale exists.
    state = run([{ type: 'begin-questions' }], state);
    state = playStage(state);
    state = run([{ type: 'enter-finale' }], state);
    expect(state.phase).toBe('finale');
    expect(state.current).toBeNull();
    expect(state.stages.map((stage) => stage.stageId)).toEqual(['stage-1', 'stage-2']);
    // The finale grants nothing on its own; the declared rewards arrive with completion.
    expect(state.rewards).toEqual([]);

    state = run([{ type: 'complete-finale', now: 500 }], state);
    expect(state.phase).toBe('complete');
    expect(state.completedAt).toBe(500);
    expect(state.rewards.map((reward) => reward.id)).toEqual(['reward-badge']);
    expect(state.rewards).toEqual(resolveAdventureRewards(PACK, ADVENTURE));
  });

  it('ignores an answer that arrives outside the answering phase', () => {
    const idle = run([{ type: 'start', sessionId: 'stage-1-session-0', now: 10 }]);
    const answered = run([{ type: 'submit-answer', answer: 'three', now: 20 }], idle);
    expect(answered).toBe(idle);
    expect(answered.current?.session.attempts).toHaveLength(0);
  });

  it('ignores completion claimed from any phase other than the finale', () => {
    expect(run([{ type: 'complete-finale' }]).phase).toBe('not-started');
    expect(run([{ type: 'complete-finale' }], startFirstStage()).phase).toBe('awaiting-answers');
  });
});

describe('the runner delegates answer handling to the game engine', () => {
  it('agrees with the engine’s evaluation for the same question and answer', () => {
    // The engine reads the correct answer from option *ordering*. If the adventure ever re-implemented
    // evaluation, this is the assertion that would fail: the runner must report exactly what
    // `evaluateAnswer` reports, for both a correct and an incorrect submission.
    for (const answer of ['three', 'four', '', null]) {
      const state = startFirstStage([{ type: 'submit-answer', answer, now: 20 }]);
      const question = ADVENTURE.stages[0] && questions[0];
      expect(state.lastEvaluation).toEqual(evaluateAnswer(question, answer));
      expect(state.current?.session.attempts.at(-1)?.evaluation).toEqual(
        evaluateAnswer(question, answer),
      );
    }
  });

  it('marks a wrong answer wrong and a right one right, exactly as the engine does', () => {
    const wrong = startFirstStage([{ type: 'submit-answer', answer: 'four', now: 20 }]);
    expect(wrong.lastEvaluation?.correct).toBe(false);
    const right = startFirstStage([{ type: 'submit-answer', answer: 'three', now: 20 }]);
    expect(right.lastEvaluation?.correct).toBe(true);
  });

  it('reports the engine’s own score, accuracy, and attempt summary for a stage', () => {
    const state = playStage(startFirstStage());
    // Driven straight through the engine, with no adventure in the picture at all.
    const engine = createGameSession(
      {
        game: PACK.games[0],
        level: PACK.levels[0],
        questions: questionsForLevel(PACK, PACK.levels[0]),
        rewards: resolveRewards(PACK.levels[0], PACK),
      },
      10,
    );
    let engineSession = engine;
    engineSession.questions.forEach((q, index) => {
      engineSession = answerCurrentQuestion(
        engineSession,
        q.options?.[0] ?? 'x',
        100 + index,
      ).session;
    });

    const result = state.lastResult!;
    expect(result.score).toBe(engineSession.score);
    expect(result.accuracy).toBe(engineSession.accuracy);
    expect(result.attempts).toEqual(engineSession.attempts.map(summaryOf));
    expect(result.attempts.every((attempt) => attempt.correct)).toBe(true);
    expect(state.stages.at(-1)?.correct).toBe(2);
    expect(state.stages.at(-1)?.total).toBe(2);
  });

  it('carries a stage’s sequence and match questions through the engine unchanged', () => {
    const sequenceAdventure: AdventureDefinition = {
      ...ADVENTURE,
      stages: [
        { id: 'only', gameId: 'game-pattern', levelId: 'pattern-level-1', title: 'Pattern' },
      ],
    };
    const state = run(
      [
        { type: 'start', sessionId: 'only-session-0', now: 10 },
        { type: 'begin-questions' },
        { type: 'submit-answer', answer: ['green', 'red', 'blue'], now: 20 },
      ],
      initialAdventureState(sequenceAdventure),
      sequenceAdventure,
    );
    // A sequence must be submitted in the authored order; the engine rejects the rotation.
    expect(state.lastEvaluation?.correct).toBe(false);
    const ordered = run(
      [
        { type: 'start', sessionId: 'only-session-0', now: 10 },
        { type: 'begin-questions' },
        { type: 'submit-answer', answer: ['red', 'blue', 'green'], now: 20 },
      ],
      initialAdventureState(sequenceAdventure),
      sequenceAdventure,
    );
    expect(ordered.lastEvaluation?.correct).toBe(true);
  });
});

describe('determinism', () => {
  it('produces the same state sequence for the same inputs and answers', () => {
    const events: AdventureEvent[] = [
      { type: 'start', sessionId: 'stage-1-session-0', now: 10 },
      { type: 'begin-questions' },
      { type: 'submit-answer', answer: 'three', now: 20 },
      { type: 'submit-answer', answer: 'five', now: 30 },
    ];
    const first = run(events);
    const second = run(events);
    expect(second).toEqual(first);
  });

  it('ignores the timestamp on an answer when deciding the outcome', () => {
    const base = run([
      { type: 'start', sessionId: 'stage-1-session-0', now: 0 },
      { type: 'begin-questions' },
    ]);
    const fast = run([{ type: 'submit-answer', answer: 'three', now: 1 }], base);
    const slow = run([{ type: 'submit-answer', answer: 'three', now: 1_000_000 }], base);
    expect(slow.phase).toBe(fast.phase);
    expect(slow.lastEvaluation).toEqual(fast.lastEvaluation);
    expect(slow.current?.session.attempts.at(-1)?.evaluation).toEqual(
      fast.current?.session.attempts.at(-1)?.evaluation,
    );
  });
});

describe('stage completion feeds the existing progression pipeline', () => {
  it('hands the stage’s game-engine result to applySessionOutcome', () => {
    const state = playStage(startFirstStage());
    // The seam is the same one /play uses: the engine's `SessionResult` becomes a `SessionOutcome`
    // and then flows through the existing, idempotent pipeline. The adventure adds no new grant path.
    const outcome = outcomeFromResult(state.lastResult!, 500);
    const after = applySessionOutcome(emptyProgression(), outcome, PACK);
    expect(after.totalXp).toBeGreaterThan(0);
    expect(after.games['game-count']?.levels['count-level-1']?.plays).toBe(1);
    expect(after.completedSessionIds).toEqual([outcome.sessionId]);
    expect(after.games['game-count']?.levels['count-level-1']?.lastCompletedAt).toBe(500);
  });

  it('grants nothing twice for a replayed stage session id', () => {
    const state = playStage(startFirstStage());
    const outcome = outcomeFromResult(state.lastResult!, 500);
    const once = applySessionOutcome(emptyProgression(), outcome, PACK);
    const twice = applySessionOutcome(once, outcome, PACK);
    expect(twice).toEqual(once);
    expect(twice.totalXp).toBe(once.totalXp);
    expect(twice.sessions).toHaveLength(1);
    expect(hasProcessedSession(twice, outcome.sessionId)).toBe(true);
  });

  it('uses the caller’s session id, so two replays share one idempotency key', () => {
    const state = startFirstStage();
    expect(state.current?.session.id).toBe('stage-1-session-0');
    expect(state.lastResult).toBeNull();
    const finished = playStage(state);
    expect(finished.lastResult?.sessionId).toBe('stage-1-session-0');
  });
});

describe('stage level selection', () => {
  const playedNotMastered: ProgressionState = {
    ...emptyProgression(),
    games: {
      'game-count': {
        plays: 1,
        xpEarned: 0,
        starsEarned: 1,
        levels: {
          'count-level-1': {
            plays: 1,
            bestScore: 10,
            bestAccuracy: 0.5,
            bestStars: 1,
            lastCompletedAt: 1,
          },
        },
        lastPlayedAt: 1,
      },
    },
  };

  it('uses the mastery frontier for a recommended stage, not the next playable level', () => {
    // The two selectors genuinely disagree here: the child has played level 1 without mastering it, and
    // level 2 is unlocked. `nextPlayableLevel` moves on; `recommendLevel` sends them back.
    const playable = nextPlayableLevel(PACK, playedNotMastered, 'game-count');
    const recommended = recommendLevel(PACK, playedNotMastered, 'game-count');
    expect(playable?.order).toBe(2);
    expect(recommended?.level.order).toBe(1);

    const stage: AdventureStageDefinition = {
      id: 'adaptive',
      gameId: 'game-count',
      levelId: 'count-level-3',
      title: 'Adaptive stage',
      useRecommendedLevel: true,
    };
    // Authored as level 3, but played as level 1 because that is what the child needs.
    expect(adventureStageLevel(PACK, playedNotMastered, stage).id).toBe('count-level-1');
  });

  it('plays the authored level when a stage is not adaptive', () => {
    const stage: AdventureStageDefinition = {
      id: 'fixed',
      gameId: 'game-count',
      levelId: 'count-level-3',
      title: 'Fixed stage',
    };
    expect(adventureStageLevel(PACK, playedNotMastered, stage).id).toBe('count-level-3');
  });

  it('falls back to the game’s first level when the authored id does not resolve', () => {
    const stage: AdventureStageDefinition = {
      id: 'broken',
      gameId: 'game-count',
      levelId: 'does-not-exist',
      title: 'Broken reference',
    };
    expect(adventureStageLevel(PACK, emptyProgression(), stage).id).toBe('count-level-1');
  });
});

describe('interruption', () => {
  it('reports a part-finished adventure as resumable', () => {
    expect(isAdventureResumable(startFirstStage())).toBe(true);
    expect(isAdventureResumable(playStage(startFirstStage()))).toBe(true);
    expect(isAdventureResumable(initialAdventureState(ADVENTURE))).toBe(false);
  });

  it('resumes into the unfinished stage from persisted state', () => {
    const before = playStage(startFirstStage());
    const persisted = before;
    // Whatever the UI persisted, reopening the adventure hands back the same stage and nothing more.
    const resumed = run([{ type: 'advance', sessionId: 'stage-2-session-0', now: 200 }], persisted);
    expect(resumed.current?.stageId).toBe('stage-2');
    expect(resumed.stages.map((stage) => stage.stageId)).toEqual(['stage-1']);
  });

  it('resumes a half-played stage on the exact question it was interrupted on', () => {
    // One answer in, mid-stage: the child left between questions.
    const interrupted = startFirstStage([{ type: 'submit-answer', answer: 'three', now: 20 }]);
    const stored = JSON.parse(JSON.stringify(toPersistedAdventure(interrupted))) as unknown;
    const resumed = restoreAdventure(PACK, emptyProgression(), ADVENTURE, stored);

    expect(resumed?.phase).toBe('awaiting-answers');
    expect(resumed?.current?.stageId).toBe('stage-1');
    // The question and the attempt are both back, so the next answer continues rather than restarts.
    expect(getActiveQuestion(resumed!.current!.session)?.id).toBe('q2');
    expect(resumed?.current?.session.attempts).toHaveLength(1);
    expect(resumed?.current?.session.attempts[0].evaluation.correct).toBe(true);
    expect(resumed?.rewards).toEqual([]);
  });

  it('keeps the session id across a save and restore, so a replay still cannot double grant', () => {
    const interrupted = startFirstStage([{ type: 'submit-answer', answer: 'three', now: 20 }]);
    const stored = JSON.parse(JSON.stringify(toPersistedAdventure(interrupted))) as unknown;
    const resumed = restoreAdventure(PACK, emptyProgression(), ADVENTURE, stored)!;
    expect(resumed.current?.session.id).toBe('stage-1-session-0');

    // Finish the restored stage, feed it to progression, then restore-and-finish again: the second
    // pass carries the same session id, so the pipeline must ignore it.
    const finished = playStage(resumed);
    const outcome = outcomeFromResult(finished.lastResult!, 600);
    const once = applySessionOutcome(emptyProgression(), outcome, PACK);
    const restoredTwice = restoreAdventure(
      PACK,
      emptyProgression(),
      ADVENTURE,
      JSON.parse(JSON.stringify(toPersistedAdventure(resumed))) as unknown,
    )!;
    const replay = outcomeFromResult(playStage(restoredTwice).lastResult!, 700);
    const twice = applySessionOutcome(once, replay, PACK);
    expect(twice).toEqual(once);
    expect(twice.totalXp).toBe(once.totalXp);
    expect(twice.sessions).toHaveLength(1);
  });

  it('re-reads questions from the pack on restore rather than trusting the stored copy', () => {
    const stored = toPersistedAdventure(startFirstStage());
    // The stored run carries progress, but no questions: they are content, so the pack supplies them.
    expect(stored.current?.session).not.toHaveProperty('questions');
    expect(isPersistedAdventure(JSON.parse(JSON.stringify(stored)))).toBe(true);

    const updatedPack: ContentPack = {
      ...PACK,
      questions: PACK.questions.map((question) =>
        question.id === 'q1' ? { ...question, prompt: 'How many apples?' } : question,
      ),
    };
    const resumed = restoreAdventure(updatedPack, emptyProgression(), ADVENTURE, stored)!;
    expect(getActiveQuestion(resumed.current!.session)?.prompt).toBe('How many apples?');
  });

  it('refuses to resume a snapshot that no longer matches the authored content', () => {
    const stored = toPersistedAdventure(startFirstStage());
    // A different adventure, a different stage count, a mismatched position, and a missing stage run
    // each mean the snapshot no longer describes this adventure.
    expect(
      restoreAdventure(PACK, emptyProgression(), ADVENTURE, { ...stored, adventureId: 'other' }),
    ).toBeNull();
    expect(
      restoreAdventure(PACK, emptyProgression(), ADVENTURE, { ...stored, stageCount: 9 }),
    ).toBeNull();
    expect(
      restoreAdventure(PACK, emptyProgression(), ADVENTURE, { ...stored, stageIndex: 1 }),
    ).toBeNull();
    expect(
      restoreAdventure(PACK, emptyProgression(), ADVENTURE, { ...stored, current: null }),
    ).toBeNull();
    // Untrusted junk is simply not a snapshot.
    expect(restoreAdventure(PACK, emptyProgression(), ADVENTURE, null)).toBeNull();
    expect(restoreAdventure(PACK, emptyProgression(), ADVENTURE, 'nope')).toBeNull();
    expect(isPersistedAdventure({ adventureId: 'a' })).toBe(false);
  });

  it('refuses to resume when the restored level has left the pack', () => {
    const stored = toPersistedAdventure(startFirstStage());
    const withoutLevel: ContentPack = {
      ...PACK,
      levels: PACK.levels.filter((entry) => entry.id !== 'count-level-1'),
    };
    expect(restoreAdventure(withoutLevel, emptyProgression(), ADVENTURE, stored)).toBeNull();
  });

  it('does not resume a finished or abandoned run, and offers a fresh start instead', () => {
    const finishedStored = toPersistedAdventure(finishFinale(playThroughBothStages()));
    const reopenedFinished = restoreAdventure(PACK, emptyProgression(), ADVENTURE, finishedStored);
    expect(reopenedFinished?.phase).toBe('complete');
    // Rewards are derived from content, never read back from storage, so a tampered blob cannot grant
    // them — a stored `rewards` array is not even part of the persisted shape.
    expect(reopenedFinished?.rewards).toEqual([]);
    expect(finishedStored).not.toHaveProperty('rewards');

    const abandonedStored = toPersistedAdventure(run([{ type: 'abandon' }], startFirstStage()));
    const reopenedAbandoned = restoreAdventure(
      PACK,
      emptyProgression(),
      ADVENTURE,
      abandonedStored,
    );
    expect(reopenedAbandoned?.phase).toBe('abandoned');
    expect(reopenedAbandoned?.rewards).toEqual([]);
  });

  it('restores a run left sitting in the finale, so the child can still finish it', () => {
    // The finale is not "resumable" in the stage sense — every stage is done — but the child who put
    // the phone down during the reward screen must not land back on not-started. Restoring the finale
    // keeps the finished-stage summaries (which `complete-finale` requires) intact.
    const finaleStored = toPersistedAdventure(
      run([{ type: 'enter-finale' }], playThroughBothStages()),
    );
    expect(finaleStored.phase).toBe('finale');

    const reopened = restoreAdventure(PACK, emptyProgression(), ADVENTURE, finaleStored);
    expect(reopened?.phase).toBe('finale');
    expect(reopened?.stages).toHaveLength(2);
    expect(reopened?.rewards).toEqual([]);
    expect(reopened?.current).toBeNull();

    // Finishing still grants only the declared rewards, once the finale is closed.
    const completed = run([{ type: 'complete-finale', now: 900 }], reopened!);
    expect(completed.phase).toBe('complete');
    expect(completed.rewards.map((reward) => reward.id)).toEqual(['reward-badge']);
  });

  it('restarts explicitly: the same entry point, with no progress carried over', () => {
    const interrupted = startFirstStage([{ type: 'submit-answer', answer: 'three', now: 20 }]);
    const restarted = run(
      [{ type: 'start', sessionId: 'stage-1-session-0', now: 1000 }, { type: 'begin-questions' }],
      interrupted,
    );

    expect(restarted.phase).toBe('awaiting-answers');
    expect(restarted.stageIndex).toBe(0);
    expect(restarted.stages).toEqual([]);
    expect(restarted.lastResult).toBeNull();
    expect(restarted.lastEvaluation).toBeNull();
    expect(restarted.current?.session.attempts).toHaveLength(0);
    // The first question again, not the one the child was interrupted on.
    expect(getActiveQuestion(restarted.current!.session)?.id).toBe('q1');
    expect(restarted.startedAt).toBe(1000);
  });

  it('scopes a stored run to one child and one adventure', () => {
    expect(adventureStorageKey('child-1', 'adventure-village')).toBe(
      'wondersprout/adventures/v1/child-1/adventure-village',
    );
    expect(adventureStorageKey('child-1', 'a')).not.toBe(adventureStorageKey('child-2', 'a'));
  });

  it('never reports an abandoned adventure complete, and grants it nothing', () => {
    let state = playStage(startFirstStage());
    state = run([{ type: 'abandon' }], state);
    expect(state.phase).toBe('abandoned');
    expect(state.completedAt).toBeNull();
    expect(state.rewards).toEqual([]);
    expect(isAdventureResumable(state)).toBe(false);

    // Even forcing the completion event cannot revive it.
    const forced = run([{ type: 'complete-finale', now: 999 }], state);
    expect(forced.phase).toBe('abandoned');
    expect(forced.rewards).toEqual([]);
    expect(forced.completedAt).toBeNull();
  });

  it('will not advance past the last stage: the finale must be named', () => {
    const atLastStage = playThroughBothStages();
    expect(atLastStage.stageIndex).toBe(ADVENTURE.stages.length - 1);
    // `advance` is for the next stage. Once the last one is done there is nothing to advance into, so
    // the finale stays unreachable except through its own event.
    const advanced = run([{ type: 'advance', sessionId: 'unused', now: 900 }], atLastStage);
    expect(advanced.phase).toBe('stage-complete');
    expect(run([{ type: 'enter-finale' }], atLastStage).phase).toBe('finale');
  });

  it('will not enter the finale before the last stage is done', () => {
    const afterFirst = playStage(startFirstStage());
    expect(run([{ type: 'enter-finale' }], afterFirst).phase).toBe('stage-complete');
  });

  it('will not complete an adventure that skipped a stage', () => {
    // A finale reached without every stage summary is refused, so a bug that skips a stage cannot
    // hand out the adventure's rewards.
    const skipped: AdventureState = {
      ...initialAdventureState(ADVENTURE),
      phase: 'finale',
      stageIndex: 2,
      stages: [],
    };
    expect(run([{ type: 'complete-finale', now: 1 }], skipped).phase).toBe('finale');
  });
});
