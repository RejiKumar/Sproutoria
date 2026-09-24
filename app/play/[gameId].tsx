import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { recommendLevel } from '@/adaptive';
import { GameScreen } from '@/components/GameScreen';
import { useContentPack } from '@/data';
import { findGame, firstLevel, questionsForLevel } from '@/game';
import { resolveRewards } from '@/game/rewards';
import { useActiveChild } from '@/parents';
import { usePlaySessionStore } from '@/state/playSessionStore';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';

export default function PlayRoute() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const contentPack = useContentPack();
  const { session, startSession, submitAnswer, done, lastResult } = usePlaySessionStore();
  const { activeChildId } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const recordResult = useProgressionStore((state) => state.recordResult);
  const requestedForRef = useRef<string | null>(null);

  useEffect(() => {
    if (!gameId || !contentPack.data) {
      return;
    }
    if (requestedForRef.current === gameId && session?.gameId === gameId) {
      return;
    }
    requestedForRef.current = gameId;
    const game = findGame(contentPack.data, gameId);
    const level =
      recommendLevel(contentPack.data, progress, gameId)?.level ??
      firstLevel(contentPack.data, gameId);
    if (!game || !level) {
      return;
    }
    const questions = questionsForLevel(contentPack.data, level);
    const rewards = resolveRewards(level, contentPack.data);
    startSession({ game, level, questions, rewards });
  }, [gameId, contentPack.data, progress, session, startSession]);

  if (contentPack.isPending) {
    return (
      <GameScreen
        session={null}
        pending
        error={null}
        onRetry={noop}
        onDone={noop}
        onSubmitAnswer={noop}
      />
    );
  }

  if (contentPack.isError || !contentPack.data) {
    return (
      <GameScreen
        session={null}
        pending={false}
        error={contentPack.error}
        onRetry={() => contentPack.refetch()}
        onDone={noop}
        onSubmitAnswer={noop}
      />
    );
  }

  const game = findGame(contentPack.data, gameId);
  if (!game) {
    return (
      <GameScreen
        session={null}
        pending={false}
        error={null}
        onRetry={noop}
        onDone={noop}
        onSubmitAnswer={noop}
      />
    );
  }

  const current = session?.gameId === gameId ? session : null;

  return (
    <GameScreen
      session={current}
      pending={false}
      error={null}
      feedback={lastResult}
      onRetry={() => contentPack.refetch()}
      onSubmitAnswer={(answer) => {
        const { result } = submitAnswer(answer);
        if (result && contentPack.data) {
          recordResult(result, contentPack.data, activeChildId);
        }
      }}
      onDone={() => {
        requestedForRef.current = null;
        done();
      }}
    />
  );
}

function noop() {
  return undefined;
}
