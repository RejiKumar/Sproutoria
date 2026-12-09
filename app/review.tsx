import { useGoBack } from '@/navigation/useGoBack';
import { useEffect, useRef } from 'react';

import { GameScreen } from '@/components/GameScreen';
import { useContentPack } from '@/data';
import type { GameDefinition, LevelDefinition } from '@/data/model/content';
import { useActiveChild } from '@/parents';
import { dueQuestionIds, selectReviewState, useReviewStore } from '@/review';
import { usePlaySessionStore } from '@/state/playSessionStore';
import { useStreakStore } from '@/streak';

/** A review is not a game with levels: it is a short mixed set that never awards stars or rewards. */
const REVIEW_GAME: GameDefinition = {
  id: 'practice-garden',
  kind: 'monster-count',
  name: 'Practice Garden',
  skillIds: [],
};
const REVIEW_LEVEL: LevelDefinition = {
  id: 'practice-garden-review',
  gameId: REVIEW_GAME.id,
  order: 1,
  questionIds: [],
};

export default function ReviewRoute() {
  const contentPack = useContentPack();
  const { activeChildId } = useActiveChild();
  const { session, startSession, submitAnswer, done, lastResult } = usePlaySessionStore();
  const reviewState = useReviewStore((state) => selectReviewState(state, activeChildId));
  const recordAttempts = useReviewStore((state) => state.recordAttempts);
  const recordPlay = useStreakStore((state) => state.recordPlay);
  const startedRef = useRef(false);
  const pack = contentPack.data;

  useEffect(() => {
    if (!pack || startedRef.current) {
      return;
    }
    startedRef.current = true;
    const byId = new Map(pack.questions.map((question) => [question.id, question]));
    const questions = dueQuestionIds(reviewState, pack, new Date())
      .map((id) => byId.get(id))
      .filter((question) => question !== undefined)
      .map((question, order) => ({ ...question, order }));
    startSession({ game: REVIEW_GAME, level: REVIEW_LEVEL, questions, rewards: [] });
  }, [pack, reviewState, startSession]);

  const current = session?.gameId === REVIEW_GAME.id ? session : null;
  const goBack = useGoBack();
  const leave = () => {
    startedRef.current = false;
    done();
    goBack();
  };

  return (
    <GameScreen
      session={current}
      pending={contentPack.isPending}
      error={contentPack.error}
      feedback={lastResult}
      onRetry={() => contentPack.refetch()}
      onSubmitAnswer={(answer) => {
        const { result } = submitAnswer(answer);
        if (result) {
          recordAttempts(activeChildId, result.attempts);
          recordPlay(activeChildId);
        }
      }}
      onDone={leave}
      onBack={leave}
    />
  );
}
