import { StyleSheet, Text, View } from 'react-native';

import { useContentPack } from '@/data';
import { ErrorState, LoadingState } from '@/components/state-views';

export default function WorldTab() {
  const contentPack = useContentPack();

  if (contentPack.isPending) {
    return <LoadingState />;
  }

  if (contentPack.isError) {
    return <ErrorState error={contentPack.error} onRetry={() => contentPack.refetch()} />;
  }

  const challengeCount = contentPack.data?.challenges.length ?? 0;

  if (challengeCount === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Worlds are on their way</Text>
        <Text style={styles.note}>Worlds for games and learning arrive in a later stage.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>World</Text>
      <Text style={styles.note}>{challengeCount} activities ready to explore.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  note: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
});
