import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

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
      <ActivityIndicator color="#3FA66B" />
      <Text style={styles.note}>{label}</Text>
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
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.note}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={styles.button}>
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const offline = isOfflineError(error);
  return (
    <View style={styles.center}>
      <Text style={styles.title}>{offline ? "You're offline" : 'Something went wrong'}</Text>
      <Text style={styles.note}>
        {offline ? 'Check your connection and try again.' : 'Please try again in a moment.'}
      </Text>
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button}>
          <Text style={styles.buttonText}>Retry</Text>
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
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  note: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
  button: {
    marginTop: 4,
    backgroundColor: '#3FA66B',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
