import { useRouter } from 'expo-router';

import { useContentPack } from '@/data';
import { ErrorState, LoadingState } from '@/components/state-views';
import { Card } from '@/design-system/Card';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';

export default function WorldTab() {
  const router = useRouter();
  const contentPack = useContentPack();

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

  const skillCount = contentPack.data?.skills.length ?? 0;
  const gameCount = contentPack.data?.games.length ?? 0;

  if (gameCount === 0) {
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

  return (
    <Screen style={styles.center}>
      <Text variant="heading" style={styles.centered}>
        World
      </Text>
      <Text variant="caption" color="textMuted" style={styles.centered}>
        {skillCount} skills · {gameCount} games ready to explore.
      </Text>
      {contentPack.data?.games.map((game) => (
        <Card key={game.id} id={game.id} onPress={() => router.push(`/play/${game.id}`)}>
          <Text variant="label">{game.name}</Text>
        </Card>
      ))}
    </Screen>
  );
}

const styles = {
  center: { alignItems: 'center' as const, justifyContent: 'center' as const },
  centered: { textAlign: 'center' as const },
};
