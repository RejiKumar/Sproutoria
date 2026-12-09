import { StyleSheet, View } from 'react-native';

import { useContentStatus } from '@/content/store';
import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export function ContentStatus() {
  const status = useContentStatus();
  const label =
    status.source === 'remote'
      ? `Content updated to v${status.installedVersion ?? 'latest'}`
      : `Bundled content v${status.bundledVersion}`;

  return (
    <View style={styles.row} testID="content-status" accessibilityLabel={label}>
      <View style={[styles.dot, status.source === 'remote' && styles.dotUpdated]} />
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSun,
  },
  dotUpdated: { backgroundColor: colors.accentLeaf },
});
