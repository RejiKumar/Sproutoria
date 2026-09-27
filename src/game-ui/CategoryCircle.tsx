import { StyleSheet, Text as RNText, View } from 'react-native';

import { PressedScale } from '@/design-system/PressedScale';
import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface CategoryCircleProps {
  label: string;
  emoji: string;
  color: string;
  onPress?: () => void;
  size?: number;
  testID?: string;
}

const CIRCLE_SIZE = 78;

export function CategoryCircle({
  label,
  emoji,
  color,
  onPress,
  size = CIRCLE_SIZE,
  testID,
}: CategoryCircleProps) {
  const circle = (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: hexToRgba('#FFFFFF', 0.18),
        },
        glowStyle({ color, radius: 18, opacity: 0.5 }),
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.halo,
          { backgroundColor: color, borderRadius: size / 2, width: size, height: size },
        ]}
      />
      <RNText style={[styles.emoji, { fontSize: size * 0.42 }]}>{emoji}</RNText>
    </View>
  );

  const content = (
    <View style={styles.item} testID={testID ?? `category-${label.toLowerCase()}`}>
      {onPress ? (
        <PressedScale
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={onPress}
          style={styles.tap}
        >
          {circle}
        </PressedScale>
      ) : (
        circle
      )}
      <Text variant="caption" style={styles.label}>
        {label}
      </Text>
    </View>
  );

  return content;
}

const styles = StyleSheet.create({
  item: {
    alignItems: 'center',
    gap: spacing.xxs,
    width: 84,
  },
  tap: {
    borderRadius: radii.pill,
  },
  circle: {
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    ...StyleSheet.absoluteFill,
    opacity: 0.3,
  },
  emoji: {
    color: palette.white,
  },
  label: {
    textAlign: 'center',
  },
});
