import { PropsWithChildren } from 'react';
import { StyleSheet, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SignOutButton } from '@/components/SignOutButton';
import { SkyBackdrop } from '@/game-ui/SkyBackdrop';
import { colors } from '@/theme/colors';
import { responsiveValue, useBreakpoints } from '@/theme/responsive';
import { spacing } from '@/theme/spacing';

export interface ScreenProps {
  style?: StyleProp<ViewStyle>;
  /** Set to false on screens that paint their own full-bleed artwork. */
  backdrop?: boolean;
}

/**
 * Screen shell for the adventure-game UI: the Skia atmosphere fills the safe
 * area, and children sit on top inside the responsive content column.
 */
export function Screen({ children, style, backdrop = true }: PropsWithChildren<ScreenProps>) {
  const insets = useSafeAreaInsets();
  const breakpoint = useBreakpoints();
  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View style={[styles.shell, { maxWidth: spacing.maxWidth }]}>
        {backdrop ? (
          <View
            pointerEvents="none"
            style={[styles.fullBleed, { top: -insets.top, bottom: -insets.bottom }]}
          >
            <SkyBackdrop />
          </View>
        ) : null}
        <View
          style={[
            styles.content,
            {
              paddingHorizontal: responsiveValue(breakpoint, {
                default: spacing.md,
                at: { tablet: spacing.xl, wide: spacing.xl },
              }),
            },
            style,
          ]}
        >
          {children}
        </View>
        <SignOutButton />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  /** Extends the atmosphere under the status and navigation bar insets. */
  fullBleed: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  shell: {
    flex: 1,
    width: '100%',
  },
  content: {
    flex: 1,
    width: '100%',
  },
});
