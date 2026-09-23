import { useContentPack } from '@/data';
import { ErrorState, LoadingState } from '@/components/state-views';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';

export default function WorldTab() {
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

  const challengeCount = contentPack.data?.challenges.length ?? 0;

  if (challengeCount === 0) {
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
        {challengeCount} activities ready to explore.
      </Text>
    </Screen>
  );
}

const styles = {
  center: { alignItems: 'center' as const, justifyContent: 'center' as const },
  centered: { textAlign: 'center' as const },
};
