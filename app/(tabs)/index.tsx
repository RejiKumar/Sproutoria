import { useRouter } from 'expo-router';
import { useShallow } from 'zustand/react/shallow';

import { ChildProfileCard } from '@/components/ChildProfileCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/state-views';
import { useContentPack } from '@/data';
import { Screen } from '@/design-system/Screen';
import { selectedWorldFor } from '@/child';
import { selectPreferences, usePreferencesStore } from '@/state/preferencesStore';
import { useChildProfiles, useActiveChild } from '@/parents';

export default function HomeTab() {
  const router = useRouter();
  const contentPack = useContentPack();
  const childProfiles = useChildProfiles();
  const { activeChildId, profile } = useActiveChild();
  const preferences = usePreferencesStore(
    useShallow((state) => selectPreferences(state, activeChildId)),
  );
  const selectedWorld = contentPack.data ? selectedWorldFor(contentPack.data, preferences) : null;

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
      <ChildProfileCard
        nickname={profile.nickname}
        avatarId={profile.avatarId}
        ageBand={profile.ageBand}
        worldName={selectedWorld?.name ?? null}
        pack={contentPack.data ?? null}
        onStart={() => router.push('/play')}
      />
    </Screen>
  );
}
