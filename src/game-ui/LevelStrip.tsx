import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/design-system/Text';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { colors } from '@/theme/colors';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface LevelStripProps {
  total: number;
  unlocked: number;
  /** Order of the level currently being played or recommended. */
  current?: number;
  tone?: string;
  /**
   * Best stars earned per level, indexed by level order (0..3 each). When
   * provided, unlocked chips show the child's earned stars Candy-Crush style.
   */
  stars?: number[];
  /** When provided, each unlocked chip becomes a button that calls back with its order. */
  onSelect?: (order: number) => void;
  testID?: string;
}

export function LevelStrip({
  total,
  unlocked,
  current,
  tone = colors.accentSun,
  stars,
  onSelect,
  testID,
}: LevelStripProps) {
  const unlockedCount = Math.max(0, Math.min(total, unlocked));
  return (
    <View testID={testID} style={styles.row}>
      {Array.from({ length: total }, (_, index) => {
        const order = index + 1;
        const isCurrent = current === order;
        const playable = order <= unlockedCount;
        const earned = stars ? (stars[order - 1] ?? 0) : null;
        const chip = (
          <View
            style={[
              styles.chip,
              earned !== null ? styles.chipWithStars : null,
              isCurrent
                ? [
                    styles.chipCurrent,
                    glowStyle({ color: tone, radius: 10, opacity: 0.22 }),
                    { borderColor: tone },
                  ]
                : playable
                  ? [styles.chipUnlocked, { borderColor: tone }]
                  : styles.chipLocked,
            ]}
          >
            <Text
              variant="label"
              style={[styles.label, isCurrent ? styles.labelCurrent : undefined]}
            >
              {order}
            </Text>
            {earned !== null ? (
              <View style={styles.starsRow}>
                {[1, 2, 3].map((star) => (
                  <Text
                    key={star}
                    variant="caption"
                    testID="level-star"
                    style={star <= earned ? styles.starEarned : styles.starEmpty}
                  >
                    ★
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        );
        if (!onSelect || !playable) {
          return <View key={order}>{chip}</View>;
        }
        const starsLabel = earned !== null ? `, ${earned} of 3 stars` : '';
        return (
          <Pressable
            key={order}
            accessibilityRole="button"
            accessibilityLabel={`Level ${order}${starsLabel}`}
            onPress={() => onSelect(order)}
            hitSlop={6}
          >
            {chip}
          </Pressable>
        );
      })}
    </View>
  );
}

const CHIP_SIZE = 34;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    borderRadius: radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWithStars: {
    width: 42,
    height: 48,
    borderRadius: radii.lg,
    gap: spacing.xxs,
    paddingVertical: spacing.xxs,
  },
  chipLocked: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    opacity: 0.55,
  },
  chipUnlocked: {
    backgroundColor: hexToRgba(colors.surface, 0.9),
  },
  chipCurrent: {
    backgroundColor: colors.accentSun,
  },
  label: {
    color: colors.textMuted,
  },
  labelCurrent: {
    color: colors.textInverse,
  },
  starsRow: {
    flexDirection: 'row',
  },
  starEarned: {
    color: palette.gold,
    fontSize: 10,
    lineHeight: 12,
  },
  starEmpty: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 12,
    opacity: 0.6,
  },
});
