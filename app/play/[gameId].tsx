import { useGoBack } from '@/navigation/useGoBack';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { isPremiumGame, resolveAccess, useBillingStore } from '@/billing';
import { GameScreen } from '@/components/GameScreen';
import { Text } from '@/design-system/Text';
import { useContentPack } from '@/data';
import { findGame, levelsForGame, questionsForLevel } from '@/game';
import { shuffleEntries } from '@/game/display';
import { resolveRewards } from '@/game/rewards';
import { useActiveChild } from '@/parents';
import { levelIsAccessible, nextPlayableLevel } from '@/progression';
import { usePlaySessionStore } from '@/state/playSessionStore';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { useReviewStore } from '@/review';
import { useStreakStore } from '@/streak';
import { spacing } from '@/theme/spacing';

export default function PlayRoute() {
  const { gameId, level } = useLocalSearchParams<{ gameId: string; level?: string }>();
  const goBack = useGoBack();
  const contentPack = useContentPack();
  const { session, startSession, submitAnswer, done, lastResult } = usePlaySessionStore();
  const { activeChildId } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const recordResult = useProgressionStore((state) => state.recordResult);
  const markStarted = useProgressionStore((state) => state.markStarted);
  const recordPlay = useStreakStore((state) => state.recordPlay);
  const recordAttempts = useReviewStore((state) => state.recordAttempts);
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
    // One request per game+level. The ref is the only guard because a second run of this effect
    // would otherwise start a second session: marking the level started updates progression, and
    // that re-render arrives here again before a mocked or slow `startSession` has set `session`.
    const requestKey = `${gameId}:${level ?? ''}`;
    if (requestedForRef.current === requestKey) {
      return;
    }
    const requestLevel =
      level !== undefined && Number.isFinite(Number(level)) ? Math.trunc(Number(level)) : 0;
    const allLevels = levelsForGame(contentPack.data, gameId);
    const requested = allLevels.find((entry) => entry.order === requestLevel);
    // A requested level must be accessible: normal progression plus the free/gated split. Anything
    // unavailable falls back to the next level the child can actually play, so a stale link cannot
    // start a locked level, skip a reward gate, or send a finished child back to level 1.
    const target =
      (requested && levelIsAccessible(contentPack.data, progress, requested) ? requested : null) ??
      nextPlayableLevel(contentPack.data, progress, gameId);
    if (!target) {
      return;
    }
    const game = findGame(contentPack.data, gameId);
    if (!game) {
      return;
    }
    const questions = shuffleEntries(questionsForLevel(contentPack.data, target), Date.now());
    const rewards = resolveRewards(target, contentPack.data);
    // Set only once a startable level exists, so a pack that cannot start this game retries later
    // instead of stranding the screen behind a spent ref.
    requestedForRef.current = requestKey;
    // Marked before the first question renders, so a level the child abandons comes back as
    // `in-progress` and offers a resume rather than looking untouched.
    markStarted(target.id, activeChildId);
    startSession({ game, level: target, questions, rewards });
  }, [
    gameId,
    level,
    contentPack.data,
    premiumLocked,
    progress,
    session,
    startSession,
    markStarted,
    activeChildId,
  ]);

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
          recordPlay(activeChildId);
          recordAttempts(activeChildId, result.attempts);
        }
      }}
      onDone={() => {
        requestedForRef.current = null;
        done();
      }}
      onBack={goBack}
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
