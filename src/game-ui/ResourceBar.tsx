import { StyleSheet, Text as RNText, View } from 'react-native';

import { Text } from '@/design-system/Text';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface ResourceChipProps {
  emoji: string;
  value: string;
  label: string;
  tone: string;
  testID?: string;
}

export function ResourceChip({ emoji, value, label, tone, testID }: ResourceChipProps) {
  return (
    <View
      testID={testID}
      accessibilityLabel={`${label}: ${value}`}
      style={[
        styles.chip,
        { borderColor: hexToRgba(tone, 0.55) },
        glowStyle({ color: tone, radius: 10, opacity: 0.22 }),
      ]}
    >
      <RNText style={styles.emoji}>{emoji}</RNText>
      <Text variant="label" style={[styles.value, { color: tone }]}>
        {value}
      </Text>
    </View>
  );
}

export interface ResourceBarProps {
  stars: number;
  xp: number;
  /** Uncollected reward items waiting to be planted in the world. */
  pending: number;
}

export function ResourceBar({ stars, xp, pending }: ResourceBarProps) {
  return (
    <View style={styles.bar} testID="world-resource-bar">
      <ResourceChip
        emoji="⭐"
        value={String(stars)}
        label="Stars"
        tone={palette.gameGold}
        testID="world-resource-stars"
      />
      <ResourceChip
        emoji="💎"
        value={String(xp)}
        label="Gems"
        tone={palette.gameCyan}
        testID="world-resource-xp"
      />
      <ResourceChip
        emoji="🎁"
        value={String(pending)}
        label="Rewards to place"
        tone={palette.gameCoral}
        testID="world-resource-pending"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    backgroundColor: hexToRgba(palette.gameAbyss, 0.7),
  },
  emoji: {
    fontSize: 14,
  },
  value: {
    fontVariant: ['tabular-nums'],
  },
});
