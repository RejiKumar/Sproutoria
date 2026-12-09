import type {
  AdventureDefinition,
  AdventureStageDefinition,
  ContentPack,
  LevelDefinition,
  QuestionDefinition,
  RewardDefinition,
} from '@/data/model/content';
import { recommendLevel } from '@/adaptive/recommend';
import { firstLevel, levelsForGame, questionsForLevel } from '@/game/content';
import { resolveRewards } from '@/game/rewards';
import {
  answerCurrentQuestion,
  createGameSession,
  getActiveQuestion,
  isSessionComplete,
} from '@/game/session';
import type {
  AnswerEvaluation,
  PlaySession,
  QuestionAttempt,
  SessionResult,
  SubmittedAnswer,
} from '@/game/types';
import type { ProgressionState } from '@/progression/types';

/**
 * The phases an adventure moves through:
 *
 * ```
 * not-started -> stage-start -> awaiting-answers -> stage-complete -> (stage-start | finale)
 *                                                                                  |
 *                                          complete <- complete-finale <-----------+
 * ```
 *
 * `finale` is its own phase rather than an alias for the last stage, because the declared rewards and
 * world change belong to the adventure as a whole and must not be reachable by a normal stage
 * transition. `abandoned` is terminal and is only ever entered from an explicit `abandon`.
 */
export type AdventurePhase =
  | 'not-started'
  | 'stage-start'
  | 'awaiting-answers'
  | 'stage-complete'
  | 'finale'
  | 'complete'
  | 'abandoned';

/** One stage's resolved run of a real `PlaySession` — this is where all the game mechanics live. */
export interface AdventureStageRun {
  stageId: string;
  gameId: string;
  levelId: string;
  title: string;
  narrative?: string;
  session: PlaySession;
}

export interface AdventureStageSummary {
  stageId: string;
  gameId: string;
  levelId: string;
  title: string;
  sessionId: string;
  score: number;
  accuracy: number;
  correct: number;
  total: number;
}

export interface AdventureState {
  adventureId: string;
  phase: AdventurePhase;
  /** 0-based index into the adventure's authored stages. Equals `stageCount` once the finale begins. */
  stageIndex: number;
  stageCount: number;
  /** The stage in flight, or `null` between stages. */
  current: AdventureStageRun | null;
  stages: AdventureStageSummary[];
  /** The game engine's result for the stage that just finished; handed to the progression pipeline. */
  lastResult: SessionResult | null;
  lastEvaluation: AnswerEvaluation | null;
  /** Rewards the adventure declares. Populated only on completion, never on abandonment. */
  rewards: RewardDefinition[];
  locationId: string;
  completedAt: number | null;
  /**
   * Recorded but never read by a transition. Overtime belongs to the game engine's per-question
   * `limitSeconds`; an adventure must not become harder or easier because the reducer saw a clock.
   */
  startedAt: number | null;
}

export type AdventureEvent =
  /** Begin the adventure: enters the first stage. `sessionId` is supplied, never minted. */
  | { type: 'start'; sessionId: string; now?: number }
  /** Show the in-flight stage's first question. */
  | { type: 'begin-questions' }
  /** Answer the in-flight stage's current question; the game engine evaluates it. */
  | { type: 'submit-answer'; answer: SubmittedAnswer; now?: number }
  /** Leave `stage-complete` for the next stage. The new stage's session id is supplied, not minted. */
  | { type: 'advance'; sessionId: string; now?: number }
  /** Leave `stage-complete` for the finale, once this was the last stage. Starts no session. */
  | { type: 'enter-finale' }
  /** Close the finale. Only the finale can reach it. */
  | { type: 'complete-finale'; now?: number }
  /** Give up. Terminal, and grants nothing. */
  | { type: 'abandon' };

/** An adventure that has not been started, for a screen that wants a state before the first event. */
export function initialAdventureState(adventure: AdventureDefinition): AdventureState {
  return {
    adventureId: adventure.id,
    phase: 'not-started',
    stageIndex: 0,
    stageCount: adventure.stages.length,
    current: null,
    stages: [],
    lastResult: null,
    lastEvaluation: null,
    rewards: [],
    locationId: adventure.locationId,
    completedAt: null,
    startedAt: null,
  };
}

/**
 * The level a stage actually plays.
 *
 * A stage with `useRecommendedLevel` plays whatever `recommendLevel` suggests for this child — the
 * mastery frontier, the lowest unlocked level they have not mastered. That is deliberately *not*
 * `nextPlayableLevel`, which answers "what does tapping Play start" and would march an adventure
 * through levels the child has already beaten. A stage without the flag plays its authored level, and
 * falls back to the game's first level if that id does not resolve, so a content gap degrades to
 * "something playable" rather than to a crash in front of a child.
 */
export function adventureStageLevel(
  pack: ContentPack,
  progress: ProgressionState,
  stage: AdventureStageDefinition,
): LevelDefinition {
  if (stage.useRecommendedLevel) {
    const recommendation = recommendLevel(pack, progress, stage.gameId);
    if (recommendation) {
      const level = levelsForGame(pack, stage.gameId).find(
        (entry) => entry.order === recommendation.level.order,
      );
      if (level) {
        return level;
      }
    }
  }
  const authored = pack.levels.find((level) => level.id === stage.levelId);
  if (authored && authored.gameId === stage.gameId) {
    return authored;
  }
  return (
    firstLevel(pack, stage.gameId) ?? {
      id: `${stage.gameId}-level-1`,
      gameId: stage.gameId,
      order: 1,
      questionIds: [],
    }
  );
}

function enterStage(
  pack: ContentPack,
  progress: ProgressionState,
  adventure: AdventureDefinition,
  state: AdventureState,
  now: number,
  sessionId: string,
): AdventureState {
  const stage = adventure.stages[state.stageIndex];
  if (!stage) {
    return state;
  }
  const game = pack.games.find((entry) => entry.id === stage.gameId);
  if (!game) {
    return { ...state, phase: 'abandoned', current: null };
  }
  const level = adventureStageLevel(pack, progress, stage);
  // The session id is supplied by the caller rather than minted here, so replaying the same event
  // sequence produces byte-identical state. `createGameSession` would otherwise call `Date.now()` and
  // a module-level counter, either of which would break determinism.
  const session = {
    ...createGameSession(
      {
        game,
        level,
        questions: questionsForLevel(pack, level),
        rewards: resolveRewards(level, pack),
      },
      now,
    ),
    id: sessionId,
  };
  return {
    ...state,
    phase: 'stage-start',
    current: {
      stageId: stage.id,
      gameId: stage.gameId,
      levelId: level.id,
      title: stage.title,
      narrative: stage.narrative,
      session,
    },
    lastResult: null,
    lastEvaluation: null,
  };
}

function summarise(run: AdventureStageRun, result: SessionResult): AdventureStageSummary {
  return {
    stageId: run.stageId,
    gameId: run.gameId,
    levelId: run.levelId,
    title: run.title,
    sessionId: result.sessionId,
    score: result.score,
    accuracy: result.accuracy,
    correct: result.attempts.filter((attempt) => attempt.correct).length,
    total: result.attempts.length,
  };
}

/** The adventure's declared rewards, resolved against the pack and dropping unknown ids. */
export function resolveAdventureRewards(
  pack: ContentPack,
  adventure: AdventureDefinition,
): RewardDefinition[] {
  const byId = new Map(pack.rewards.map((reward) => [reward.id, reward]));
  return adventure.rewardIds.flatMap((id) => {
    const reward = byId.get(id);
    return reward ? [reward] : [];
  });
}

/**
 * The pure adventure reducer. It owns story, stage sequencing, and transitions — nothing else.
 *
 * Answer handling is delegated wholesale to the game engine's `answerCurrentQuestion`, because that
 * function encodes the subtlest contract in the repository: `evaluateAnswer` reads the correct answer
 * from the option *ordering*. Re-implementing it here would put that contract at risk for no gain.
 *
 * The reducer performs no I/O, and no branch depends on a timestamp, so identical inputs and identical
 * submitted answers always produce identical state.
 */
export function reduceAdventure(
  pack: ContentPack,
  progress: ProgressionState,
  adventure: AdventureDefinition,
  state: AdventureState,
  event: AdventureEvent,
): AdventureState {
  switch (event.type) {
    case 'start': {
      const started = { ...initialAdventureState(adventure), startedAt: event.now ?? null };
      return enterStage(pack, progress, adventure, started, event.now ?? 0, event.sessionId);
    }

    case 'begin-questions': {
      const run = state.current;
      if (state.phase !== 'stage-start' || !run || !getActiveQuestion(run.session)) {
        return state;
      }
      return { ...state, phase: 'awaiting-answers' };
    }

    case 'submit-answer': {
      const run = state.current;
      if (state.phase !== 'awaiting-answers' || !run) {
        return state;
      }
      // Delegated. The game engine owns correctness, scoring, and whether the session has finished.
      const submitted = answerCurrentQuestion(run.session, event.answer, event.now ?? 0);
      const stageComplete = isSessionComplete(submitted.session);
      const stages = submitted.result
        ? [
            ...state.stages.filter((entry) => entry.stageId !== run.stageId),
            summarise(run, submitted.result),
          ]
        : state.stages;
      return {
        ...state,
        current: { ...run, session: submitted.session },
        stages,
        lastEvaluation: submitted.evaluation,
        lastResult: submitted.result ?? state.lastResult,
        phase: stageComplete ? 'stage-complete' : 'awaiting-answers',
      };
    }

    case 'advance': {
      // Advancing past the last stage is refused rather than quietly entering the finale, so the
      // finale is only ever reached by naming it.
      if (state.phase !== 'stage-complete' || state.stageIndex >= state.stageCount - 1) {
        return state;
      }
      const next: AdventureState = {
        ...state,
        stageIndex: state.stageIndex + 1,
        current: null,
        phase: 'stage-start',
      };
      return enterStage(pack, progress, adventure, next, event.now ?? 0, event.sessionId);
    }

    case 'enter-finale': {
      if (state.phase !== 'stage-complete' || state.stageIndex < state.stageCount - 1) {
        return state;
      }
      // Rewards are resolved by `complete-finale`, never here: entering the finale grants nothing.
      return { ...state, phase: 'finale', stageIndex: state.stageIndex + 1, current: null };
    }

    case 'complete-finale': {
      // Two conditions, both structural: the run has to be in the finale, and every authored stage has
      // to have a completed summary. An abandoned run has no route into the finale at all, which is
      // what makes "an abandoned adventure is never reported complete" a property of the machine
      // rather than a check some caller has to remember to make.
      if (state.phase !== 'finale' || state.stages.length < state.stageCount) {
        return state;
      }
      return {
        ...state,
        phase: 'complete',
        current: null,
        rewards: resolveAdventureRewards(pack, adventure),
        completedAt: event.now ?? null,
      };
    }

    case 'abandon': {
      if (state.phase === 'complete') {
        return state;
      }
      return { ...state, phase: 'abandoned', current: null, rewards: [] };
    }

    default:
      return state;
  }
}

/** The question the in-flight stage is asking, or `null` when none is. */
export function adventureCurrentQuestion(state: AdventureState): QuestionDefinition | null {
  return state.current ? getActiveQuestion(state.current.session) : null;
}

/** Attempts made so far in the in-flight stage. */
export function adventureStageAttempts(state: AdventureState): QuestionAttempt[] {
  return state.current?.session.attempts ?? [];
}

/**
 * Whether an adventure was left part-finished, which is what offers a child a resume rather than a
 * cold restart. A stage in flight or waiting to be answered is in progress; a finished or abandoned
 * adventure is not.
 */
export function isAdventureResumable(state: AdventureState): boolean {
  return (
    state.phase === 'stage-start' ||
    state.phase === 'awaiting-answers' ||
    state.phase === 'stage-complete'
  );
}
