import { PropsWithChildren } from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';

import { radii } from '@/theme/radii';

export interface PressedScaleProps extends PressableProps {
  style?: StyleProp<ViewStyle>;
}

/**
 * Game-control wrapper. Controls used to dip and spring on every tap; the press animation is
 * gone on purpose, so a tap now simply acts. The component and its props stay, so every control
 * that uses it keeps its look and behaviour apart from the animation.
 */
export function PressedScale({
  children,
  style,
  ...pressableProps
}: PropsWithChildren<PressedScaleProps>) {
  return (
    <Pressable {...pressableProps} style={[styles.base, style]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.md,
  },
});
