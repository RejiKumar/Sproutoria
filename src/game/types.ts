import type {
  GameDefinition,
  LevelDefinition,
  QuestionDefinition,
  RewardDefinition,
} from '@/data/model/content';

export const DEFAULT_QUESTION_SECONDS = 30;

export type PlaySessionState = 'idle' | 'active' | 'complete';

export type SubmittedAnswer = readonly string[] | string | null;

export interface AnswerEvaluation {
  correct: boolean;
  manual?: boolean;
}

export interface QuestionAttempt {
  question: QuestionDefinition;
  submittedAt: number;
  submittedAnswer: SubmittedAnswer;
  evaluation: AnswerEvaluation;
  overtime: boolean;
}

export interface PlaySession {
  id: string;
  gameId: string;
  gameName: string;
  levelId: string;
  levelOrder: number;
  state: PlaySessionState;
  questions: QuestionDefinition[];
  currentIndex: number;
  attempts: QuestionAttempt[];
  startedAt: number;
  questionStartedAt: number | null;
  limitSeconds: number;
  score: number;
  accuracy: number;
  rewarded: RewardDefinition[];
}

export interface AttemptSummary {
  questionId: string;
  correct: boolean;
  overtime: boolean;
}

export interface SessionResult {
  gameId: string;
  gameName: string;
  levelId: string;
  levelOrder: number;
  /** Stable id of the play session that produced this result; the idempotency key for rewards. */
  sessionId: string;
  attempts: AttemptSummary[];
  score: number;
  accuracy: number;
  rewarded: RewardDefinition[];
}

export interface TimingSnapshot {
  elapsed: number;
  remaining: number;
  overtime: boolean;
}

export interface SessionInput {
  game: GameDefinition;
  level: LevelDefinition;
  questions: QuestionDefinition[];
  rewards: RewardDefinition[];
  limitSeconds?: number;
}

export interface SubmitAnswerResult {
  session: PlaySession;
  evaluation: AnswerEvaluation;
  result?: SessionResult;
}
