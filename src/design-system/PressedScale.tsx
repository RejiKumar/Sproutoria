import { PropsWithChildren } from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/motion';
import { radii } from '@/theme/radii';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressedScaleProps extends PressableProps {
  style?: StyleProp<ViewStyle>;
}

/**
 * Game-control press feedback: the control dips quickly, then springs back past
 * its resting size before settling. No opacity fade, so taps read as a physical
 * push rather than a dissolve.
 */
export function PressedScale({
  children,
  style,
  onPressIn,
  onPressOut,
  ...pressableProps
}: PropsWithChildren<PressedScaleProps>) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - motion.press.scale * pressed.value }],
  }));

  return (
    <AnimatedPressable
      {...pressableProps}
      onPressIn={(event) => {
        pressed.value = withTiming(1, { duration: motion.press.duration });
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.value = withSpring(0, {
          damping: motion.press.popDamping,
          stiffness: motion.press.popStiffness,
          mass: motion.press.popMass,
          velocity: motion.press.popVelocity,
          overshootClamping: false,
        });
        onPressOut?.(event);
      }}
      style={[styles.base, style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.md,
  },
});
