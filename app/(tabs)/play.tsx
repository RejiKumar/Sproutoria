import { useRouter } from 'expo-router';
import { useShallow } from 'zustand/react/shallow';

import { explainRecommendation, recommendLevel } from '@/adaptive';
import { isPremiumGame, isEntitled, useBillingStore } from '@/billing';
import { EmptyState, LoadingState } from '@/components/state-views';
import { useContentPack } from '@/data';
import { Card } from '@/design-system/Card';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { totalLevelCount, unlockedLevelCount } from '@/progression';
import { useActiveChild } from '@/parents';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';

export default function PlayTab() {
  const router = useRouter();
  const contentPack = useContentPack();
  const { activeChildId } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const owned = useBillingStore((state) => state.owned);

  if (contentPack.isPending) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (contentPack.isError || !contentPack.data) {
    return (
      <Screen>
        <EmptyState
          title="Games arrive in a later stage"
          message="Head to the World tab to see what's ready to explore."
          actionLabel="View World"
          onAction={() => router.push('/world')}
        />
      </Screen>
    );
  }

  if (contentPack.data.games.length === 0) {
    return (
      <Screen>
        <EmptyState
          title="Games arrive in a later stage"
          message="Head to the World tab to see what's ready to explore."
          actionLabel="View World"
          onAction={() => router.push('/world')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Text variant="heading">Play</Text>
      {contentPack.data.games.map((game) => {
        const unlocked = unlockedLevelCount(contentPack.data, progress, game.id);
        const total = totalLevelCount(contentPack.data, game.id);
        const recommendation = recommendLevel(contentPack.data, progress, game.id);
        const premiumLocked =
          isPremiumGame(contentPack.data, game.id) && !isEntitled(game.id, owned);
        return (
          <Card key={game.id} id={game.id} onPress={() => router.push(`/play/${game.id}`)}>
            <Text variant="label">{game.name}</Text>
            <Text variant="caption" color="textMuted">
              Levels {unlocked} of {total}
            </Text>
            {recommendation ? (
              <Text variant="caption" color="textMuted" testID="recommendation-note">
                {explainRecommendation(recommendation)}
              </Text>
            ) : null}
            {premiumLocked ? (
              <Text variant="caption" color="textMuted" testID="premium-badge">
                For parents
              </Text>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}
