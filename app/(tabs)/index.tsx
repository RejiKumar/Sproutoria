import { useRouter } from 'expo-router';

import { useChildProfiles, useActiveChild } from '@/parents';
import { EmptyState, ErrorState, LoadingState } from '@/components/state-views';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { spacing } from '@/theme/spacing';

export default function HomeTab() {
  const router = useRouter();
  const childProfiles = useChildProfiles();
  const { profile } = useActiveChild();

  if (childProfiles.isLoading) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (childProfiles.isError) {
    return (
      <Screen>
        <ErrorState error={childProfiles.error} onRetry={() => childProfiles.refetch()} />
      </Screen>
    );
  }

  if (!profile) {
    return (
      <Screen>
        <EmptyState
          title="Pick a child profile"
          message="Set up or select a child profile in the parent area to start playing."
          actionLabel="Open parent area"
          onAction={() => router.push('/parent')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Text variant="title">Welcome, {profile.nickname}!</Text>
      <Text variant="caption" color="textMuted" style={styles.note}>
        Pick the Play tab to start. More is coming soon.
      </Text>
    </Screen>
  );
}

const styles = {
  note: { marginTop: spacing.xs },
} as const;
