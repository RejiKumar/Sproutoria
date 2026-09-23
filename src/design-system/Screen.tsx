import { PropsWithChildren } from 'react';
import { StyleSheet, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export interface ScreenProps {
  style?: StyleProp<ViewStyle>;
}

export function Screen({ children, style }: PropsWithChildren<ScreenProps>) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrapper, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={[styles.content, style]}>{children}</View>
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
    paddingHorizontal: spacing.lg,
  },
});
