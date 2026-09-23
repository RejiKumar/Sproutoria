import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useChildProfiles, useActiveChild } from '@/parents';
import { EmptyState, ErrorState, LoadingState } from '@/components/state-views';

export default function HomeTab() {
  const router = useRouter();
  const childProfiles = useChildProfiles();
  const { profile } = useActiveChild();

  if (childProfiles.isLoading) {
    return <LoadingState />;
  }

  if (childProfiles.isError) {
    return <ErrorState error={childProfiles.error} onRetry={() => childProfiles.refetch()} />;
  }

  if (!profile) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Pick a child profile"
          message="Set up or select a child profile in the parent area to start playing."
          actionLabel="Open parent area"
          onAction={() => router.push('/parent')}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome, {profile.nickname}!</Text>
      <Text style={styles.note}>Pick the Play tab to start. More is coming soon.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  note: {
    fontSize: 14,
    opacity: 0.7,
  },
});
