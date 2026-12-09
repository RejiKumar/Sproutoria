import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { PressedScale } from '@/design-system/PressedScale';
import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  accessibilityLabel,
}: ButtonProps) {
  const isSecondary = variant === 'secondary';
  const inactive = disabled || loading;

  return (
    <PressedScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={inactive ? undefined : onPress}
      style={[styles.button, isSecondary && styles.secondary, inactive && styles.inactive]}
    >
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator testID="ds-button-loading" color={colors.textInverse} />
        ) : (
          <Text variant="label" color={isSecondary ? 'text' : 'textOnBrand'}>
            {label}
          </Text>
        )}
      </View>
    </PressedScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  secondary: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inactive: {
    opacity: 0.55,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
});
