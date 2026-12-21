import { BackButton } from '@/design-system/BackButton';
import { useEffect, useMemo, useState } from 'react';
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

import { DeleteAccount } from '@/account/DeleteAccountSection';
import { useAuth } from '@/auth';
import { ParentControls } from '@/controls';
import { avatarMeta } from '@/child';
import { ContentSafetySummary } from '@/components/content-safety';
import { ContentStatus } from '@/components/content-status';
import { OfflineBanner } from '@/components/OfflineBanner';
import { ParentDashboard } from '@/components/ParentDashboard';
import { ParentGate } from '@/components/parent-gate';
import { ParentQuests } from '@/components/parent-quests';
import { ParentReminders } from '@/components/parent-reminders';
import { ParentShop } from '@/components/parent-shop';
import { PrivacyCenter } from '@/components/privacy-center';
import { useContentPack } from '@/data';
import { AvatarBadge } from '@/design-system/AvatarBadge';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { FREE_LEVEL_LIMIT, emptyProgression, levelAccess } from '@/progression';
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

  // Progress is saved against the active child, so never leave a family with profiles but none active.
  const hasActive = children.some((child) => child.childId === activeChildId);
  useEffect(() => {
    if (!hasActive && children.length > 0) {
      setActiveChild(children[0].childId);
    }
  }, [hasActive, children, setActiveChild]);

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
            onPress={() => setActiveChild(child.childId)}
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

/**
 * Reward levels are the levels past the free range. `recordUnlock` is the one place a gate opens, so
 * it lives here on the parent surface rather than on the child's world: a parent approving an unlock
 * is the sole path, which is also the path a rewarded-ad provider would write to once one exists.
 */
function RewardLevelsSection() {
  const { data: children = [], isLoading } = useChildProfiles();
  const { data: pack } = useContentPack();
  const progressByChild = useProgressionStore(useShallow((state) => state.progressByChild));
  const recordUnlock = useProgressionStore((state) => state.recordUnlock);

  /**
   * Only the reward levels this child is actually waiting on, not every level past the free range.
   * Listing all of them would be a wall of buttons — 50 rows on the bundled pack — most of which open
   * a level the child cannot reach yet. A row appears when the level is still `gated` (waiting on its
   * own reward) or the child already holds the unlock, so the list stays in step with the gate the
   * child sees and an approval does not make the row disappear.
   */
  const rewardRows = useMemo(() => {
    if (!pack) {
      return [];
    }
    return children.map((child) => {
      const progress = progressByChild[child.childId] ?? emptyProgression();
      const unlocked = new Set(progress.rewardedUnlocks);
      const rows = pack.levels
        .filter((level) => level.order > FREE_LEVEL_LIMIT)
        .map((level) => ({
          level,
          gameName: pack.games.find((entry) => entry.id === level.gameId)?.name ?? level.gameId,
          access: levelAccess(pack, progress, level),
          isUnlocked: unlocked.has(level.id),
        }))
        .filter((row) => row.access === 'gated' || row.isUnlocked);
      return { child, rows };
    });
  }, [children, pack, progressByChild]);

  if (isLoading || !pack) {
    return null;
  }

  return (
    <View style={styles.dashboard}>
      <Text variant="heading">Reward levels</Text>
      <Text variant="caption" color="textMuted">
        Levels past {FREE_LEVEL_LIMIT} need a reward before{' '}
        {children.length === 1 ? 'your child' : 'a child'} can play them. Each one opens as soon as
        the level before it has been played.
      </Text>
      {children.length === 0 ? (
        <Text variant="caption" color="textMuted" style={styles.empty}>
          Add a child profile to unlock reward levels.
        </Text>
      ) : (
        rewardRows.map(({ child, rows }) => (
          <View
            key={child.childId}
            style={styles.rewardGroup}
            testID={`reward-levels-${child.childId}`}
          >
            <Text variant="label">{child.nickname}</Text>
            {rows.length === 0 ? (
              <Text variant="caption" color="textMuted" style={styles.empty}>
                No reward levels are waiting yet.
              </Text>
            ) : (
              rows.map(({ level, gameName, isUnlocked }) => (
                <View key={level.id} style={styles.rewardRow}>
                  <Text variant="caption" style={styles.rewardLabel}>
                    {gameName} level {level.order}
                  </Text>
                  {isUnlocked ? (
                    <Text variant="caption" color="textMuted" style={styles.empty}>
                      unlocked
                    </Text>
                  ) : (
                    <Button
                      label="Unlock"
                      variant="secondary"
                      onPress={() => recordUnlock(level.id, child.childId)}
                      accessibilityLabel={`Unlock ${gameName} level ${level.order} for ${child.nickname}`}
                    />
                  )}
                </View>
              ))
            )}
          </View>
        ))
      )}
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
  const uid = useParentUid();
  const queryClient = useQueryClient();
  const offline = useOffline();

  return (
    <ParentGate>
      <Screen>
        <ScrollView contentContainerStyle={styles.content}>
          <BackButton />
          <View style={styles.header}>
            <Text variant="title">Parent area</Text>
            <Text variant="caption" color="textMuted">
              Signed in as {auth.email ?? 'parent'}
            </Text>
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
          <RewardLevelsSection />
          <ParentControls />
          <ParentQuests />
          <ContentStatus />
          <ContentSafetySummary />
          <ParentShop />
          <ParentReminders />
          <PrivacyCenter />
          <DeleteAccount />
        </ScrollView>
      </Screen>
    </ParentGate>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.lg, gap: spacing.lg },
  dashboard: { gap: spacing.sm },
  rewardGroup: { gap: spacing.xxs, marginTop: spacing.xs },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  rewardLabel: { flex: 1 },
  header: { gap: spacing.xxs },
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
