import { PropsWithChildren, useEffect } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type EasingFunction,
  type EasingFunctionFactory,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/motion/reduce-motion';
import { motion, type EaseToken } from '@/theme/motion';

const EASE_PRESETS: Record<EaseToken, EasingFunction | EasingFunctionFactory> = {
  standard: Easing.out(Easing.cubic),
  emphasize: Easing.bezier(0.22, 1, 0.36, 1),
  soft: Easing.out(Easing.quad),
};

export interface MotionPrimitiveProps {
  active?: boolean;
  retriggerId?: string | number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Entrance: a short, snappy rise. Content never fades, so tapping through
 * questions and menus reads as an instant swap instead of a dissolve.
 */
export function Reveal({
  active = true,
  retriggerId,
  style,
  testID,
  children,
}: PropsWithChildren<MotionPrimitiveProps>) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(active ? 0 : 1);

  useEffect(() => {
    if (reduceMotion || !active) {
      return;
    }
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: motion.reveal.duration,
      easing: EASE_PRESETS[motion.ease.standard],
    });
  }, [active, retriggerId, reduceMotion, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [motion.reveal.fromOpacity, 1]),
    transform: [
      {
        translateY: interpolate(progress.value, [0, 1], [motion.reveal.fromY, 0]),
      },
    ],
  }));

  if (reduceMotion) {
    return (
      <View testID={testID} style={style}>
        {children}
      </View>
    );
  }

  return (
    <Animated.View testID={testID} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

/**
 * Pop: scales into place with a spring overshoot. Used for reward pops.
 */
export function Pop({
  active = false,
  retriggerId,
  style,
  testID,
  children,
}: PropsWithChildren<MotionPrimitiveProps>) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(active ? 0 : 1);

  useEffect(() => {
    if (reduceMotion || !active) {
      return;
    }
    progress.value = 0;
    progress.value = withSpring(1, { stiffness: 190, damping: 12 });
  }, [active, retriggerId, reduceMotion, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 1]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.8, 1]) }],
  }));

  if (reduceMotion) {
    return (
      <View testID={testID} style={style}>
        {children}
      </View>
    );
  }

  return (
    <Animated.View testID={testID} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

/**
 * Pulse: a one-shot emphasize (scale up then back). Used for correct-answer confirm.
 */
export function Pulse({
  active = false,
  retriggerId,
  style,
  testID,
  children,
}: PropsWithChildren<MotionPrimitiveProps>) {
  const reduceMotion = useReduceMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || !active) {
      return;
    }
    pulse.value = 0;
    pulse.value = withSequence(
      withTiming(1, {
        duration: motion.feedback.correct.duration,
        easing: EASE_PRESETS[motion.ease.standard],
      }),
      withTiming(0, { duration: motion.feedback.correct.duration }),
    );
  }, [active, retriggerId, reduceMotion, pulse]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: 1 + (motion.feedback.correct.overshoot - 1) * pulse.value,
      },
    ],
  }));

  if (reduceMotion) {
    return (
      <View testID={testID} style={style}>
        {children}
      </View>
    );
  }

  return (
    <Animated.View testID={testID} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

/**
 * Float: a gentle endless bob used for idle mascot and decorative elements.
 * Respects reduce-motion by rendering a static view.
 */
export function Float({
  active = true,
  style,
  testID,
  children,
}: PropsWithChildren<MotionPrimitiveProps>) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || !active) {
      return;
    }
    progress.value = withRepeat(
      withTiming(1, {
        duration: motion.idle.floatDuration,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    return () => cancelAnimation(progress);
  }, [active, reduceMotion, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(progress.value, [0, 1], [0, -motion.idle.floatDistance]),
      },
    ],
  }));

  if (reduceMotion) {
    return (
      <View testID={testID} style={style}>
        {children}
      </View>
    );
  }

  return (
    <Animated.View testID={testID} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

/**
 * Shake: horizontal error shake for incorrect-answer feedback.
 */
export function Shake({
  active = false,
  retriggerId,
  style,
  testID,
  children,
}: PropsWithChildren<MotionPrimitiveProps>) {
  const reduceMotion = useReduceMotion();
  const offset = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || !active) {
      return;
    }
    const amplitude = motion.feedback.incorrect.shakeAmplitude;
    const duration = motion.feedback.incorrect.duration;
    offset.value = withSequence(
      withTiming(-amplitude, { duration: duration / 4 }),
      withTiming(amplitude, { duration: duration / 2 }),
      withTiming(-amplitude / 2, { duration: duration / 4 }),
      withTiming(0, { duration: duration / 4 }),
    );
  }, [active, retriggerId, reduceMotion, offset]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }));

  if (reduceMotion) {
    return (
      <View testID={testID} style={style}>
        {children}
      </View>
    );
  }

  return (
    <Animated.View testID={testID} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}
