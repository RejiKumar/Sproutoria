import { StyleSheet, View } from 'react-native';

import { Button } from '@/design-system/Button';
import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export function reviewMessage(count: number): string {
  return count === 1
    ? '1 thing is ready to practise again'
    : `${count} things are ready to practise again`;
}

/** Shown on WORLD only when something is due; renders nothing otherwise. */
export function ReviewCard({ count, onPress }: { count: number; onPress: () => void }) {
  if (count <= 0) {
    return null;
  }
  return (
    <View style={styles.card} testID="review-card">
      <Text variant="heading">🌿</Text>
      <View style={styles.body}>
        <Text variant="label">Practice Garden</Text>
        <Text variant="caption" color="textMuted" testID="review-message">
          {reviewMessage(count)}
        </Text>
      </View>
      <Button label="Practise" onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  body: { flex: 1, gap: spacing.xs },
});
