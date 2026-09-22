import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { env, envLabel, isFirebaseConfigured } from '@/config/env';

export function EnvBanner() {
  const insets = useSafeAreaInsets();
  const environment = envLabel(env.appEnv);
  const firebaseReady = isFirebaseConfigured();

  return (
    <View pointerEvents="none" style={[styles.banner, { bottom: insets.bottom + 8 }]}>
      <Text style={styles.badge}>env: {environment}</Text>
      <Text style={[styles.badge, firebaseReady ? styles.ok : styles.warn]}>
        firebase: {firebaseReady ? 'configured' : 'unconfigured (inert)'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  badge: {
    fontSize: 11,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(32, 20, 10, 0.75)',
    color: '#FFFFFF',
  },
  ok: { color: '#B8F5C9' },
  warn: { color: '#FFD9A0' },
});
