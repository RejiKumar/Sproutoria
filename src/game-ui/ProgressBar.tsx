import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import { hexToRgba } from '@/theme/glow';

export interface ProgressBarProps {
  /** Fraction between 0 and 1. */
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function ProgressBar({
  progress: rawProgress,
  color = colors.primary,
  trackColor,
  height = 10,
  style,
  testID,
}: ProgressBarProps) {
  const progress = Math.max(0, Math.min(1, rawProgress));
  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
      style={[styles.track, { height, backgroundColor: trackColor ?? colors.surfaceMuted }, style]}
    >
      <View
        style={{
          width: `${progress * 100}%`,
          height,
          borderRadius: radii.pill,
          backgroundColor: color,
          boxShadow: [
            {
              color: hexToRgba(color, 0.12),
              offsetX: 0,
              offsetY: 0,
              blurRadius: 4,
            },
          ],
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: radii.pill,
    overflow: 'hidden',
    width: '100%',
    height: 10,
    marginVertical: spacing.xxs,
  },
});
