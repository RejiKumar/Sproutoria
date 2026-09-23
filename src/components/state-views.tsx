import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

const OFFLINE_HINTS = [
  'network',
  'offline',
  'internet',
  'fetch failed',
  'failed to fetch',
  'network request failed',
  'unavailable',
];

export function isOfflineError(error: unknown): boolean {
  if (!error) {
    return false;
  }
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  if (code.toLowerCase().includes('network') || code.toLowerCase() === 'unavailable') {
    return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  const haystack = `${code} ${message}`.toLowerCase();
  return OFFLINE_HINTS.some((hint) => haystack.includes(hint));
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} />
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
    </View>
  );
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.center}>
      <Text variant="heading" style={styles.centered}>
        {title}
      </Text>
      {message ? (
        <Text variant="caption" color="textMuted" style={styles.centered}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={styles.button}>
          <Text variant="label" color="textOnBrand">
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const offline = isOfflineError(error);
  return (
    <View style={styles.center}>
      <Text variant="heading" style={styles.centered}>
        {offline ? "You're offline" : 'Something went wrong'}
      </Text>
      <Text variant="caption" color="textMuted" style={styles.centered}>
        {offline ? 'Check your connection and try again.' : 'Please try again in a moment.'}
      </Text>
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button}>
          <Text variant="label" color="textOnBrand">
            Retry
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  centered: {
    textAlign: 'center',
  },
  button: {
    marginTop: spacing.xxs,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
});
