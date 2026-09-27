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

const CIRCLE_SIZE = 70;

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
        { width: size, height: size, backgroundColor: color },
        { borderColor: hexToRgba(palette.white, 0.28) },
        glowStyle({ color, radius: 14, opacity: 0.4 }),
      ]}
    >
      <View pointerEvents="none" style={styles.shade} />
      <View pointerEvents="none" style={styles.gloss} />
      <RNText style={[styles.emoji, { fontSize: size * 0.4 }]}>{emoji}</RNText>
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
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
    </View>
  );

  return content;
}

const styles = StyleSheet.create({
  item: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  tap: {
    borderRadius: radii.pill,
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 2,
    overflow: 'hidden',
  },
  /** Darkens the lower half so the solid fill still reads as a sphere. */
  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: '45%',
    backgroundColor: hexToRgba(palette.gameDeep, 0.45),
  },
  gloss: {
    position: 'absolute',
    top: '8%',
    left: '14%',
    width: '72%',
    height: '38%',
    borderRadius: radii.pill,
    backgroundColor: hexToRgba(palette.white, 0.22),
  },
  emoji: {
    color: palette.white,
  },
  label: {
    textAlign: 'center',
    color: colors.text,
  },
});
