import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { useContentPack } from '@/data';
import { ErrorState, LoadingState } from '@/components/state-views';
import { WorldMap } from '@/components/WorldMap';
import { Card } from '@/design-system/Card';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { useProgressionStore } from '@/state/progressionStore';
import { spacing } from '@/theme/spacing';
import { buildWorldState } from '@/world';

export default function WorldTab() {
  const router = useRouter();
  const contentPack = useContentPack();
  const collectedRewardIds = useProgressionStore((state) => state.progress.collectedRewardIds);

  if (contentPack.isPending) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (contentPack.isError) {
    return (
      <Screen>
        <ErrorState error={contentPack.error} onRetry={() => contentPack.refetch()} />
      </Screen>
    );
  }

  const world = contentPack.data?.worlds[0];
  const skillCount = contentPack.data?.skills.length ?? 0;
  const gameCount = contentPack.data?.games.length ?? 0;

  if (!world) {
    return (
      <Screen style={styles.center}>
        <Text variant="heading" style={styles.centered}>
          Worlds are on their way
        </Text>
        <Text variant="caption" color="textMuted" style={styles.centered}>
          Worlds for games and learning arrive in a later stage.
        </Text>
      </Screen>
    );
  }

  const worldState = buildWorldState(contentPack.data, world.id, collectedRewardIds);

  return (
    <Screen style={styles.center}>
      <Text variant="caption" color="textMuted" style={styles.centered}>
        {skillCount} skills · {gameCount} games ready to explore.
      </Text>
      <WorldMap worldName={world.name} state={worldState} />
      <View style={styles.games}>
        <Text variant="label">Games</Text>
        {contentPack.data?.games.map((game) => (
          <Card key={game.id} id={game.id} onPress={() => router.push(`/play/${game.id}`)}>
            <Text variant="label">{game.name}</Text>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = {
  center: { alignItems: 'center' as const, justifyContent: 'center' as const },
  centered: { textAlign: 'center' as const },
  games: { width: '100%' as const, gap: spacing.sm, marginTop: spacing.lg },
};
