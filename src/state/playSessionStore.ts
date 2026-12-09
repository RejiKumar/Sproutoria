import { create } from 'zustand';

import { answerCurrentQuestion, createGameSession } from '@/game/session';
import type { PlaySession, SessionInput, SubmitAnswerResult } from '@/game/types';

export interface AnswerFeedback {
  correct: boolean;
  questionId: string;
}

export interface PlaySessionStore {
  session: PlaySession | null;
  lastResult: AnswerFeedback | null;
  startSession: (input: SessionInput) => PlaySession;
  submitAnswer: (submittedAnswer: unknown) => Omit<SubmitAnswerResult, 'session'>;
  done: () => void;
}

export const usePlaySessionStore = create<PlaySessionStore>((set, get) => ({
  session: null,
  lastResult: null,
  startSession: (input) => {
    const session = createGameSession(input);
    set({ session, lastResult: null });
    return session;
  },
  submitAnswer: (submittedAnswer) => {
    const current = get().session;
    if (!current) {
      throw new Error('Cannot submit an answer before starting a session.');
    }
    const answeredQuestion = current.questions[current.currentIndex];
    const { session, evaluation, result } = answerCurrentQuestion(current, submittedAnswer);
    set({
      session,
      lastResult: {
        correct: evaluation.correct,
        questionId: answeredQuestion?.id ?? '',
      },
    });
    return { evaluation, result };
  },
  done: () => set({ session: null, lastResult: null }),
}));
