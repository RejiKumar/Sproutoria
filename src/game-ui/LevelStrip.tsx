import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/design-system/Text';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface LevelStripProps {
  total: number;
  unlocked: number;
  /** Order of the level currently being played or recommended. */
  current?: number;
  tone?: string;
  /** When provided, each unlocked chip becomes a button that calls back with its order. */
  onSelect?: (order: number) => void;
  testID?: string;
}

export function LevelStrip({
  total,
  unlocked,
  current,
  tone = colors.accentSun,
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
        const chip = (
          <View
            style={[
              styles.chip,
              isCurrent
                ? [
                    styles.chipCurrent,
                    glowStyle({ color: tone, radius: 10, opacity: 0.5 }),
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
          </View>
        );
        if (!onSelect || !playable) {
          return <View key={order}>{chip}</View>;
        }
        return (
          <Pressable
            key={order}
            accessibilityRole="button"
            accessibilityLabel={`Level ${order}`}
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
});
