import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export interface LevelDotsProps {
  unlocked: number;
  total: number;
  color?: string;
  size?: number;
  testID?: string;
}

export function LevelDots({
  unlocked,
  total,
  color = colors.accentSun,
  size = 10,
  testID,
}: LevelDotsProps) {
  const filled = Math.max(0, Math.min(total, unlocked));
  return (
    <View testID={testID} style={styles.row}>
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
            },
            index < filled ? { backgroundColor: color, borderColor: color } : styles.locked,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  dot: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  locked: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
  },
});
