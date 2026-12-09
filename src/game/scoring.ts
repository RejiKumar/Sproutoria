import { normalizeAnswer } from '@/game/rules';
import type { AnswerEvaluation, QuestionAttempt, SessionResult } from '@/game/types';

export const BASE_SCORE_PER_QUESTION = 100;

export function computeAttemptScore(evaluation: AnswerEvaluation, overtime: boolean): number {
  if (!evaluation.correct) {
    return 0;
  }
  return overtime ? Math.round(BASE_SCORE_PER_QUESTION / 2) : BASE_SCORE_PER_QUESTION;
}

export function computeAccuracy(attempts: Pick<QuestionAttempt, 'evaluation'>[]): number {
  if (attempts.length === 0) {
    return 0;
  }
  const correct = attempts.filter((attempt) => attempt.evaluation.correct).length;
  return correct / attempts.length;
}

export function computeSessionResult(session: {
  gameId: string;
  gameName: string;
  levelId: string;
  levelOrder: number;
  sessionId: string;
  attempts: QuestionAttempt[];
  rewarded: SessionResult['rewarded'];
}): SessionResult {
  const score = session.attempts.reduce(
    (total, attempt) => total + computeAttemptScore(attempt.evaluation, attempt.overtime),
    0,
  );
  const accuracy = computeAccuracy(session.attempts);
  return {
    gameId: session.gameId,
    gameName: session.gameName,
    levelId: session.levelId,
    levelOrder: session.levelOrder,
    sessionId: session.sessionId,
    attempts: session.attempts.map((attempt) => ({
      questionId: attempt.question.id,
      correct: attempt.evaluation.correct,
      overtime: attempt.overtime,
    })),
    score,
    accuracy,
    rewarded: session.rewarded,
  };
}

export function isSubmittedAnswerEmpty(answer: unknown): boolean {
  return normalizeAnswer(answer).length === 0;
}
