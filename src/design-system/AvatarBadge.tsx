import { StyleSheet, Text as RNText, View } from 'react-native';

import { accentColor } from '@/theme/accent';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';

export interface AvatarBadgeProps {
  emoji: string;
  id?: string | number;
  size?: number;
}

export function AvatarBadge({ emoji, id, size = 48 }: AvatarBadgeProps) {
  const badgeSize = Math.max(24, Math.round(size));
  const fontSize = Math.round(badgeSize * 0.5);
  const seed = id !== undefined ? id : emoji;

  return (
    <View
      accessibilityLabel={emoji}
      style={[
        styles.badge,
        {
          width: badgeSize,
          height: badgeSize,
          borderRadius: radii.pill,
          backgroundColor: accentColor(seed),
        },
      ]}
    >
      <RNText style={[styles.emoji, { fontSize, lineHeight: fontSize * 1.2 }]}>{emoji}</RNText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    color: palette.white,
  },
});
