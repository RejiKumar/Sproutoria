import { useGoBack } from '@/navigation/useGoBack';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';

import { AdventureScreen } from '@/components/AdventureScreen';
import { GameScreen } from '@/components/GameScreen';
import { EmptyState } from '@/components/state-views';
import { Screen } from '@/design-system/Screen';
import { trackEvent } from '@/analytics/track';
import type { ContentPack } from '@/data/model/content';
import { useActiveChild } from '@/parents';
import { useAdventureRun } from '@/state/adventureHooks';
import { useProgressionStore } from '@/state/progressionStore';
import { useReviewStore } from '@/review';
import { useStreakStore } from '@/streak';

export default function AdventureRoute() {
  const { adventureId } = useLocalSearchParams<{ adventureId: string }>();
  const goBack = useGoBack();
  const { activeChildId } = useActiveChild();
  const { contentPack, adventure, run, progress, dispatch } = useAdventureRun(
    activeChildId,
    adventureId ?? '',
  );
  const recordResult = useProgressionStore((state) => state.recordResult);
  const recordPlay = useStreakStore((state) => state.recordPlay);
  const recordAttempts = useReviewStore((state) => state.recordAttempts);
  const recordAdventureCompletion = useProgressionStore((state) => state.recordAdventureCompletion);
  const startedEventSent = useRef(false);

  useEffect(() => {
    if (!run || run.phase === 'not-started' || startedEventSent.current) {
      return;
    }
    startedEventSent.current = true;
    trackEvent('adventure_started', { count: run.stageCount });
  }, [run?.phase]);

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

  if (!activeChildId || !adventure) {
    return (
      <Screen>
        <EmptyState
          title="Adventure not available"
          message="Pick a child in the parent area, or choose a different adventure."
          actionLabel="Go back"
          onAction={goBack}
        />
      </Screen>
    );
  }

  return (
    <AdventureScreen
      pack={contentPack.data}
      adventure={adventure}
      run={run}
      onBack={goBack}
      dispatch={(event) =>
        dispatch({
          pack: contentPack.data as ContentPack,
          progress,
          adventure,
          childId: activeChildId,
          event,
        })
      }
      onStageComplete={(result) => {
        recordResult(result, contentPack.data as ContentPack, activeChildId);
        recordPlay(activeChildId);
        recordAttempts(activeChildId, result.attempts);
        trackEvent('stage_completed', { count: result.attempts.length });
      }}
      onAdventureComplete={() => {
        recordAdventureCompletion(adventure.id, adventure.rewardIds, activeChildId);
        trackEvent('adventure_completed', { count: adventure.stages.length });
      }}
    />
  );
}

function noop() {
  return undefined;
}
