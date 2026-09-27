import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { recommendLevel } from '@/adaptive';
import { isPremiumGame, resolveAccess, useBillingStore } from '@/billing';
import { GameScreen } from '@/components/GameScreen';
import { Text } from '@/design-system/Text';
import { useContentPack } from '@/data';
import { findGame, firstLevel, levelsForGame, questionsForLevel } from '@/game';
import { shuffleEntries } from '@/game/display';
import { resolveRewards } from '@/game/rewards';
import { useActiveChild } from '@/parents';
import { levelIsUnlocked } from '@/progression';
import { usePlaySessionStore } from '@/state/playSessionStore';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { spacing } from '@/theme/spacing';

export default function PlayRoute() {
  const { gameId, level } = useLocalSearchParams<{ gameId: string; level?: string }>();
  const router = useRouter();
  const goBack = () => router.back();
  const contentPack = useContentPack();
  const { session, startSession, submitAnswer, done, lastResult } = usePlaySessionStore();
  const { activeChildId } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const recordResult = useProgressionStore((state) => state.recordResult);
  const owned = useBillingStore((state) => state.owned);
  const initializeBilling = useBillingStore((state) => state.initialize);
  const requestedForRef = useRef<string | null>(null);

  useEffect(() => {
    void initializeBilling([]);
  }, [initializeBilling]);

  const data = contentPack.data;
  const premiumLocked =
    !!gameId && !!data && isPremiumGame(data, gameId) && resolveAccess(gameId, owned) === 'locked';

  useEffect(() => {
    if (!gameId || !contentPack.data || premiumLocked) {
      return;
    }
    if (requestedForRef.current === gameId && session?.gameId === gameId) {
      return;
    }
    requestedForRef.current = gameId;
    const requestLevel =
      level !== undefined && Number.isFinite(Number(level)) ? Math.trunc(Number(level)) : 0;
    const allLevels = levelsForGame(contentPack.data, gameId);
    const requested = allLevels.find((entry) => entry.order === requestLevel);
    const fallback =
      recommendLevel(contentPack.data, progress, gameId)?.level ??
      firstLevel(contentPack.data, gameId);
    const target =
      requested && levelIsUnlocked(contentPack.data, progress, requested) ? requested : fallback;
    if (!target) {
      return;
    }
    const game = findGame(contentPack.data, gameId);
    if (!game) {
      return;
    }
    const questions = shuffleEntries(questionsForLevel(contentPack.data, target), Date.now());
    const rewards = resolveRewards(target, contentPack.data);
    startSession({ game, level: target, questions, rewards });
  }, [gameId, level, contentPack.data, premiumLocked, progress, session, startSession]);

  const levels = data ? levelsForGame(data, gameId) : [];
  const currentLevel = session?.gameId === gameId && session ? session.levelOrder : undefined;

  if (contentPack.isPending) {
    return (
      <GameScreen
        session={null}
        pending
        error={null}
        onRetry={noop}
        onDone={noop}
        onSubmitAnswer={noop}
        onBack={goBack}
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
        onBack={goBack}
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
        onBack={goBack}
      />
    );
  }

  const current = session?.gameId === gameId ? session : null;

  if (premiumLocked) {
    return (
      <View style={styles.lock} testID="premium-lock">
        <Text variant="heading">{game?.name ?? 'This game'}</Text>
        <Text variant="caption" color="textMuted" style={styles.lockText}>
          This is a premium extra for parents. Ask a parent to unlock it.
        </Text>
      </View>
    );
  }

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
      onBack={goBack}
      levelNumber={currentLevel}
      totalLevels={levels.length}
    />
  );
}

function noop() {
  return undefined;
}

const styles = StyleSheet.create({
  lock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  lockText: { textAlign: 'center' },
});
