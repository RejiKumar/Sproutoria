import { StyleSheet, View } from 'react-native';

import type { AdventureJournalEntry } from '@/adventure/selection';
import { RoundControl } from '@/game-ui/GameTopBar';
import { GlowCard } from '@/game-ui/GlowCard';
import { Text } from '@/design-system/Text';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import { hexToRgba } from '@/theme/glow';

const STATUS_LABEL: Record<AdventureJournalEntry['status'], string> = {
  'not-started': 'Begin',
  'in-progress': 'Continue',
  complete: 'Completed',
};

/**
 * One adventure in a list (World places, Discover journal). The status label is a *rendering* of the
 * journal entry; whether tapping opens the route is decided by `startable` — the same predicate the
 * adventure route itself uses — so a card can never offer an adventure whose first stage the route
 * would refuse to play.
 */
export function AdventureCard({
  entry,
  onPress,
  testID,
}: {
  entry: AdventureJournalEntry;
  onPress: () => void;
  testID?: string;
}) {
  const ready = entry.startable;
  const prompt = ready ? STATUS_LABEL[entry.status] : 'Grow more first';
  return (
    <GlowCard testID={testID} accessibilityLabel={`${entry.adventure.title} adventure, ${prompt}`}>
      <View style={styles.row}>
        <View style={styles.emblemBox}>
          <Text variant="heading" style={styles.emblem}>
            🗺️
          </Text>
        </View>
        <View style={styles.info}>
          <Text variant="label" style={styles.title}>
            {entry.adventure.title}
          </Text>
          <Text variant="caption" color="textMuted" style={styles.meta} testID={`${testID}-meta`}>
            {entry.locationName ?? 'Across the world'} · {entry.adventure.stages.length} stages
            {entry.status === 'in-progress'
              ? ` · ${entry.stagesComplete}/${entry.adventure.stages.length} done`
              : ''}
          </Text>
        </View>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.statusChip, !ready && styles.statusChipMuted]}
          testID={`${testID}-status`}
        >
          <Text variant="caption" style={[styles.statusLabel, !ready && styles.statusLabelMuted]}>
            {prompt}
          </Text>
        </View>
      </View>
      <RoundControl
        glyph="➜"
        label={
          ready ? `Open ${entry.adventure.title}` : `${entry.adventure.title} is not ready yet`
        }
        onPress={ready ? onPress : undefined}
        testID={`${testID}-open`}
      />
    </GlowCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  emblemBox: {
    width: 56,
    height: 56,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameBlueBright, 0.35),
    backgroundColor: hexToRgba(palette.gameDeep, 0.4),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblem: { fontSize: 28 },
  info: { flex: 1, gap: spacing.xxs },
  title: { color: palette.gameSnow, flexWrap: 'wrap' },
  meta: { flexWrap: 'wrap' },
  statusChip: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameGold, 0.6),
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  statusChipMuted: {
    borderColor: hexToRgba(palette.gameSnow, 0.25),
  },
  statusLabel: { color: palette.gameGold },
  statusLabelMuted: { color: hexToRgba(palette.gameSnow, 0.5) },
});
