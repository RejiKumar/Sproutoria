import type { QuestionDefinition } from '@/data/model/content';

import { evaluateAnswer } from '@/game/rules';
import { computeAccuracy, computeAttemptScore, computeSessionResult } from '@/game/scoring';
import {
  DEFAULT_QUESTION_SECONDS,
  type PlaySession,
  type QuestionAttempt,
  type SessionInput,
  type SubmittedAnswer,
  type SubmitAnswerResult,
} from '@/game/types';

let sessionCounter = 0;

export function createGameSessionId(): string {
  sessionCounter += 1;
  return `session-${Date.now().toString(36)}-${sessionCounter.toString(36)}`;
}

export function sortByOrder<T extends { order: number }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => a.order - b.order);
}

export function createGameSession(input: SessionInput, now = Date.now()): PlaySession {
  const questions = sortByOrder(input.questions);
  const limitSeconds = input.limitSeconds ?? DEFAULT_QUESTION_SECONDS;
  const immediateComplete = questions.length === 0;
  return {
    id: createGameSessionId(),
    gameId: input.game.id,
    gameName: input.game.name,
    levelId: input.level.id,
    levelOrder: input.level.order,
    state: immediateComplete ? 'complete' : 'active',
    questions,
    currentIndex: 0,
    attempts: [],
    startedAt: now,
    questionStartedAt: immediateComplete ? null : now,
    limitSeconds,
    score: 0,
    accuracy: 0,
    rewarded: immediateComplete ? [] : input.rewards,
  };
}

export function getActiveQuestion(session: PlaySession): QuestionDefinition | null {
  if (session.state !== 'active') {
    return null;
  }
  return session.questions[session.currentIndex] ?? null;
}

export function isSessionComplete(session: PlaySession): boolean {
  return session.state === 'complete';
}

export function answerCurrentQuestion(
  session: PlaySession,
  submittedAnswer: unknown,
  now = Date.now(),
): SubmitAnswerResult {
  const question = getActiveQuestion(session);
  if (!question) {
    throw new Error('Cannot answer: no active question in session.');
  }

  const evaluation = evaluateAnswer(question, submittedAnswer);
  const overtime =
    session.questionStartedAt === null
      ? false
      : now - session.questionStartedAt > session.limitSeconds * 1000;
  const normalized: SubmittedAnswer = Array.isArray(submittedAnswer)
    ? [...submittedAnswer]
    : submittedAnswer == null
      ? null
      : typeof submittedAnswer === 'string'
        ? submittedAnswer
        : String(submittedAnswer);
  const attempt: QuestionAttempt = {
    question,
    submittedAt: now,
    submittedAnswer: normalized,
    evaluation,
    overtime,
  };

  const nextIndex = session.currentIndex + 1;
  const finished = nextIndex >= session.questions.length;
  const attempts = [...session.attempts, attempt];
  const score = attempts.reduce(
    (total, entry) => total + computeAttemptScore(entry.evaluation, entry.overtime),
    0,
  );
  const accuracy = computeAccuracy(attempts);

  const next: PlaySession = {
    ...session,
    state: finished ? 'complete' : 'active',
    currentIndex: finished ? session.questions.length : nextIndex,
    attempts,
    questionStartedAt: finished ? null : now,
    score,
    accuracy,
  };

  if (!finished) {
    return { session: next, evaluation };
  }

  const result = computeSessionResult({
    gameId: next.gameId,
    gameName: next.gameName,
    levelId: next.levelId,
    levelOrder: next.levelOrder,
    sessionId: next.id,
    attempts: next.attempts,
    rewarded: next.rewarded,
  });
  return { session: next, evaluation, result };
}
