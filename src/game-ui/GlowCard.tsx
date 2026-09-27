import { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { PressedScale } from '@/design-system/PressedScale';
import { colors } from '@/theme/colors';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface GlowCardProps {
  /** Accent color used for the tinted border, inner glow, and halo. */
  tone?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

/**
 * Rounded game-style card with a colored edge tint and a soft outer halo.
 * Keeps the same child layout contract as the design-system `Card`.
 */
export function GlowCard({
  children,
  tone = colors.accentGrape,
  onPress,
  style,
  testID,
  accessibilityLabel,
}: PropsWithChildren<GlowCardProps>) {
  const card = (
    <View
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        { borderColor: hexToRgba(tone, 0.6) },
        glowStyle({ color: tone, radius: 18, opacity: 0.16 }),
        style,
      ]}
    >
      <View pointerEvents="none" style={[styles.tint, { backgroundColor: tone }]} />
      <View style={styles.body}>{children}</View>
    </View>
  );

  if (onPress) {
    return (
      <PressedScale
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        testID={testID}
        style={styles.pressable}
      >
        {card}
      </PressedScale>
    );
  }

  return card;
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: radii.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  tint: {
    ...StyleSheet.absoluteFill,
    opacity: 0.12,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
});
