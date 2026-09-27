import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useShallow } from 'zustand/react/shallow';

import { useAuth, useAuthActions } from '@/auth';
import { avatarMeta } from '@/child';
import { ContentSafetySummary } from '@/components/content-safety';
import { ContentStatus } from '@/components/content-status';
import { OfflineBanner } from '@/components/OfflineBanner';
import { ParentDashboard } from '@/components/ParentDashboard';
import { ParentGate } from '@/components/parent-gate';
import { ParentReminders } from '@/components/parent-reminders';
import { ParentShop } from '@/components/parent-shop';
import { PrivacyCenter } from '@/components/privacy-center';
import { useContentPack } from '@/data';
import { AvatarBadge } from '@/design-system/AvatarBadge';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { useProgressionStore } from '@/state/progressionStore';
import { requestAppSync } from '@/sync/runtime';
import {
  AGE_BANDS,
  AVATAR_IDS,
  canAddChild,
  childProfilesQueryKey,
  useActiveChild,
  useChildProfiles,
  useCreateChild,
  useDeleteChild,
  useOffline,
  useParentUid,
  validateChildProfile,
} from '@/parents';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

function AddChildForm() {
  const { data: children = [], isLoading } = useChildProfiles();
  const { mutateAsync: createChild, isPending } = useCreateChild();

  const [nickname, setNickname] = useState('');
  const [avatarId, setAvatarId] = useState<string>(AVATAR_IDS[0]);
  const [ageBand, setAgeBand] = useState<string>(AGE_BANDS[0]);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return <ActivityIndicator color={colors.primary} />;
  }

  const atCap = !canAddChild(children.length);

  async function onSubmit() {
    const validation = validateChildProfile({ nickname, avatarId, ageBand });
    if (!validation.ok) {
      setError(validation.errors[0]?.message ?? 'Please fix the form.');
      return;
    }
    const result = await createChild(validation.input);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setNickname('');
    setError(null);
  }

  if (atCap) {
    return (
      <Text variant="caption" color="textMuted">
        A parent can have up to 3 child profiles.
      </Text>
    );
  }

  return (
    <View style={styles.card}>
      <Text variant="heading">Add a child profile</Text>
      <TextInput
        style={styles.input}
        placeholder="Nickname"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Nickname"
        maxLength={24}
        value={nickname}
        onChangeText={setNickname}
      />

      <Text variant="label" color="textMuted">
        Avatar
      </Text>
      <View style={styles.pillRow}>
        {AVATAR_IDS.map((id) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`Avatar ${id}`}
            onPress={() => setAvatarId(id)}
            style={[styles.pill, avatarId === id && styles.pillActive]}
          >
            <Text style={[styles.pillText, avatarId === id && styles.pillTextActive]}>
              {id.replace('sprout-', '')}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text variant="label" color="textMuted">
        Age band
      </Text>
      <View style={styles.pillRow}>
        {AGE_BANDS.map((band) => (
          <Pressable
            key={band}
            accessibilityRole="button"
            onPress={() => setAgeBand(band)}
            style={[styles.pill, ageBand === band && styles.pillActive]}
          >
            <Text style={[styles.pillText, ageBand === band && styles.pillTextActive]}>{band}</Text>
          </Pressable>
        ))}
      </View>

      {error ? (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      ) : null}

      <Button label="Add child" loading={isPending} onPress={onSubmit} />
    </View>
  );
}

function ChildList() {
  const { data: children = [], isLoading, isError } = useChildProfiles();
  const { activeChildId, setActiveChild } = useActiveChild();
  const { mutateAsync: deleteChild, isPending } = useDeleteChild();

  if (isLoading) {
    return <ActivityIndicator color={colors.primary} />;
  }

  if (isError) {
    return (
      <Text variant="caption" color="danger">
        Could not load children. Pull to retry.
      </Text>
    );
  }

  if (children.length === 0) {
    return (
      <Text variant="caption" color="textMuted" style={styles.empty}>
        No child profiles yet.
      </Text>
    );
  }

  return (
    <View style={styles.childList}>
      {children.map((child) => {
        const active = child.childId === activeChildId;
        return (
          <Pressable
            key={child.childId}
            accessibilityRole="button"
            onPress={() => setActiveChild(active ? null : child.childId)}
            style={[styles.childCard, active && styles.childCardActive]}
          >
            <AvatarBadge emoji={avatarMeta(child.avatarId).initial} id={child.childId} size={40} />
            <View style={styles.childInfo}>
              <Text variant="body" style={styles.childName}>
                {child.nickname}
              </Text>
              <Text variant="label" color="textMuted">
                {child.ageBand} · avatar {child.avatarId}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={isPending}
              hitSlop={10}
              onPress={() => deleteChild(child.childId)}
              style={styles.deleteButton}
            >
              <Text variant="label" color="danger">
                Remove
              </Text>
            </Pressable>
          </Pressable>
        );
      })}
    </View>
  );
}

function DashboardSection() {
  const { data: children = [], isLoading } = useChildProfiles();
  const { data: pack } = useContentPack();
  const progressByChild = useProgressionStore(useShallow((state) => state.progressByChild));

  if (isLoading || !pack) {
    return null;
  }

  return (
    <View style={styles.dashboard}>
      <Text variant="heading">Learning dashboard</Text>
      <ParentDashboard profiles={children} progressByChild={progressByChild} pack={pack} />
    </View>
  );
}

export default function ParentHomeScreen() {
  const auth = useAuth();
  const { signOut } = useAuthActions();
  const uid = useParentUid();
  const queryClient = useQueryClient();
  const offline = useOffline();

  return (
    <ParentGate>
      <Screen>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Text variant="title">Parent area</Text>
            <Text variant="caption" color="textMuted">
              Signed in as {auth.email ?? 'parent'}
            </Text>
            <View style={styles.signOut}>
              <Button label="Sign out" variant="secondary" onPress={signOut} />
            </View>
          </View>

          <OfflineBanner
            visible={offline}
            onRetry={() => {
              void queryClient.invalidateQueries({ queryKey: childProfilesQueryKey(uid) });
              requestAppSync();
            }}
          />

          <ChildList />
          <AddChildForm />
          <DashboardSection />
          <ContentStatus />
          <ContentSafetySummary />
          <ParentShop />
          <ParentReminders />
          <PrivacyCenter />
        </ScrollView>
      </Screen>
    </ParentGate>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: spacing.lg, gap: spacing.lg },
  dashboard: { gap: spacing.sm },
  header: { gap: spacing.xxs },
  signOut: { alignSelf: 'flex-start', marginTop: spacing.xs },
  childList: { gap: spacing.xs },
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  childCardActive: { borderColor: colors.primary, backgroundColor: colors.surfaceMuted },
  childInfo: { flex: 1 },
  childName: { fontWeight: '600' },
  deleteButton: { padding: spacing.xxs },
  empty: { fontStyle: 'italic' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surfaceMuted,
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  pillActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  pillText: { fontSize: 13, fontWeight: '600', color: colors.text },
  pillTextActive: { color: colors.textOnBrand },
});
