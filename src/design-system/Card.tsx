import { PropsWithChildren } from 'react';
import { StyleSheet, StyleProp, View, ViewStyle } from 'react-native';

import { PressedScale } from '@/design-system/PressedScale';
import { accentColor } from '@/theme/accent';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface CardProps {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  id?: string | number;
}

export function Card({ children, onPress, style, id }: PropsWithChildren<CardProps>) {
  const accent = accentColor(id !== undefined ? id : 'card');
  const cardStyle = [styles.card, { borderColor: accent }, style];

  if (onPress) {
    return (
      <PressedScale
        accessibilityRole="button"
        onPress={onPress}
        style={cardStyle as StyleProp<ViewStyle>}
      >
        <View style={styles.body}>{children}</View>
      </PressedScale>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  body: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: spacing.xs,
  },
});
