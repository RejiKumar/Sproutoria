import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { env, envLabel, isFirebaseConfigured } from '@/config/env';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export function EnvBanner() {
  const insets = useSafeAreaInsets();
  const environment = envLabel(env.appEnv);
  const firebaseReady = isFirebaseConfigured();

  return (
    <View pointerEvents="none" style={[styles.banner, { bottom: insets.bottom + spacing.xs }]}>
      <Text style={styles.badge}>env: {environment}</Text>
      <Text style={[styles.badge, { color: firebaseReady ? colors.accentLeaf : colors.accentSun }]}>
        firebase: {firebaseReady ? 'configured' : 'unconfigured (inert)'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: spacing.xs,
    right: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  badge: {
    fontSize: 11,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: spacing.xxs,
    borderRadius: radii.pill,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
  },
});
