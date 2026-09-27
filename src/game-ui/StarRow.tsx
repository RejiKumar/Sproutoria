import { StyleSheet, Text as RNText, View } from 'react-native';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export interface StarRowProps {
  count: number;
  total?: number;
  size?: number;
  testID?: string;
}

const STAR = '★';

export function StarRow({ count, total = 3, size = 18, testID }: StarRowProps) {
  const filled = Math.max(0, Math.min(total, count));
  return (
    <View testID={testID} style={styles.row}>
      {Array.from({ length: total }, (_, index) => (
        <RNText
          key={index}
          style={[
            styles.star,
            { fontSize: size, lineHeight: size * 1.2 },
            index < filled ? styles.filled : styles.empty,
          ]}
        >
          {STAR}
        </RNText>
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
  star: {
    color: colors.surfaceMuted,
  },
  filled: {
    color: colors.accentSun,
  },
  empty: {
    color: colors.surfaceMuted,
  },
});
