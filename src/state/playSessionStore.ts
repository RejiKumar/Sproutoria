import { create } from 'zustand';

import { answerCurrentQuestion, createGameSession } from '@/game/session';
import type { PlaySession, SessionInput, SubmitAnswerResult } from '@/game/types';

export interface PlaySessionStore {
  session: PlaySession | null;
  startSession: (input: SessionInput) => PlaySession;
  submitAnswer: (submittedAnswer: unknown) => Omit<SubmitAnswerResult, 'session'>;
  done: () => void;
}

export const usePlaySessionStore = create<PlaySessionStore>((set, get) => ({
  session: null,
  startSession: (input) => {
    const session = createGameSession(input);
    set({ session });
    return session;
  },
  submitAnswer: (submittedAnswer) => {
    const current = get().session;
    if (!current) {
      throw new Error('Cannot submit an answer before starting a session.');
    }
    const { session, evaluation, result } = answerCurrentQuestion(current, submittedAnswer);
    set({ session });
    return { evaluation, result };
  },
  done: () => set({ session: null }),
}));
