import { PropsWithChildren } from 'react';
import { StyleSheet, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';
import { responsiveValue, useBreakpoints } from '@/theme/responsive';
import { spacing } from '@/theme/spacing';

export interface ScreenProps {
  style?: StyleProp<ViewStyle>;
}

export function Screen({ children, style }: PropsWithChildren<ScreenProps>) {
  const insets = useSafeAreaInsets();
  const breakpoint = useBreakpoints();
  return (
    <View style={[styles.wrapper, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View
        style={[
          styles.content,
          {
            paddingHorizontal: responsiveValue(breakpoint, {
              default: spacing.lg,
              at: { tablet: spacing.xl, wide: spacing.xl },
            }),
          },
          style,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: spacing.maxWidth,
    alignSelf: 'center',
    paddingTop: spacing.sm,
  },
});
