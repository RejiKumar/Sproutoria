import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface OfflineBannerProps {
  visible?: boolean;
  onRetry?: () => void;
}

export function OfflineBanner({ visible = false, onRetry }: OfflineBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <View
      style={styles.banner}
      accessibilityLabel="You are offline — changes sync when you reconnect."
    >
      <View style={styles.dot} />
      <Text variant="caption" color="textMuted" style={styles.copy}>
        You are offline — changes sync when you reconnect.
      </Text>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry"
          hitSlop={5}
          onPress={onRetry}
          style={styles.retry}
        >
          <Text variant="label" color="primary">
            Retry
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSun,
  },
  copy: { flex: 1 },
  retry: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
});
