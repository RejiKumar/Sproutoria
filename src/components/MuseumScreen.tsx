import { BackButton } from '@/design-system/BackButton';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { EmptyState } from '@/components/state-views';
import { useContentPack } from '@/data';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import type { MuseumArtifact } from '@/museum';
import { museumOverview } from '@/museum';
import { useActiveChild } from '@/parents';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const KIND_TITLES: Record<MuseumArtifact['kind'], string> = {
  collectible: 'A collectible sprout found by you',
  badge: 'A badge earned on one of your best days',
  currency: 'Growth you can spend in the parent area',
};

/**
 * The Knowledge Museum: a summary-first view over the child's collected rewards. The list renders one
 * bounded page of artifacts and only the expanded row shows detail, so a long collection never mounts
 * every detail at once. Nothing here is persisted — it is all derived from progression.
 */
export function MuseumScreen() {
  const contentPack = useContentPack();
  const { activeChildId } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (contentPack.isPending) {
    return (
      <Screen>
        <BackButton />
        <Text variant="caption" color="textMuted">
          Opening the museum…
        </Text>
      </Screen>
    );
  }

  const pack = contentPack.data;
  if (!activeChildId || !pack) {
    return (
      <Screen>
        <BackButton />
        <EmptyState
          title="No sprout yet"
          message="Choose or add a child profile to visit their Knowledge Museum."
        />
      </Screen>
    );
  }

  const { artifacts, total, hasMore } = museumOverview(pack, progress);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BackButton />
        <Text variant="heading">Knowledge Museum</Text>
        <Text variant="caption" color="textMuted">
          {total === 0
            ? 'Everything you collect on your journey gathers here.'
            : `${total} thing${total === 1 ? '' : 's'} gathered so far.`}
        </Text>

        {artifacts.length === 0 ? (
          <EmptyState
            title="Nothing here yet"
            message="Collect sprouts, earn badges and grow your world — they all come to the museum."
          />
        ) : (
          <View style={styles.list}>
            {artifacts.map((artifact) => {
              const expanded = artifact.rewardId === expandedId;
              return (
                <View key={artifact.rewardId} style={styles.artifact}>
                  <Button
                    label={artifact.name}
                    variant={expanded ? 'primary' : 'secondary'}
                    accessibilityLabel={`Museum artifact ${artifact.name}`}
                    onPress={() => setExpandedId(expanded ? null : artifact.rewardId)}
                  />
                  {expanded ? (
                    <View style={styles.detail}>
                      <Text variant="caption" color="textMuted">
                        {KIND_TITLES[artifact.kind]}
                      </Text>
                      <Text variant="label">Value {artifact.value}</Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
            {hasMore ? (
              <Text variant="caption" color="textMuted">
                {total - artifacts.length} more in your collection.
              </Text>
            ) : null}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  list: {
    gap: spacing.sm,
  },
  artifact: {
    gap: spacing.xs,
  },
  detail: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 8,
    gap: spacing.xs,
  },
});
