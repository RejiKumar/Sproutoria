import { useEffect } from 'react';
import { StyleSheet, Text as RNText } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/motion/reduce-motion';
import { motion } from '@/theme/motion';

const FLOWERS = ['🌸', '🌺', '🌻', '💐', '🌷', '🌼'] as const;

interface FlowerConfig {
  emoji: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  scale: number;
  rotate: number;
  delay: number;
  size: number;
}

/** Flowers fan out from the middle of the answer, each on its own beat. */
const PETALS: readonly FlowerConfig[] = Array.from({ length: 6 }, (_, index) => {
  const angle = (index / 6) * Math.PI * 2 - Math.PI / 2;
  const spread = 0.7 + (index % 3) * 0.22;
  return {
    emoji: FLOWERS[index % FLOWERS.length],
    x: 50,
    y: 46,
    dx: Math.cos(angle) * 120 * spread,
    dy: Math.abs(Math.sin(angle)) * 74 * spread,
    scale: 0.8 + (index % 3) * 0.22,
    rotate: index % 2 === 0 ? 22 : -26,
    delay: index * 55,
    size: 30 + (index % 3) * 10,
  };
});

function Flower({ config }: { config: FlowerConfig }) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    progress.value = withDelay(
      config.delay,
      withSequence(
        withSpring(1, { damping: 8, stiffness: 220, mass: 0.7 }),
        withTiming(0, {
          duration: motion.burst.particleDuration,
          easing: Easing.in(Easing.quad),
        }),
      ),
    );
  }, [reduceMotion, progress, config]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.12, 0.75, 1], [0, 1, 1, 0]),
    transform: [
      { translateX: config.dx * progress.value },
      { translateY: -config.dy * progress.value },
      { rotate: `${config.rotate * progress.value}deg` },
      { scale: progress.value * config.scale },
    ],
  }));

  if (reduceMotion) {
    return null;
  }

  return (
    <Animated.View
      style={[styles.petal, { left: `${config.x}%`, top: `${config.y}%` }, animatedStyle]}
    >
      <RNText style={{ fontSize: config.size }}>{config.emoji}</RNText>
    </Animated.View>
  );
}

/**
 * Flower pop for a correct answer: blooms spring open from the praise banner and
 * float away, shown together with the appreciation message.
 */
export function FlowerBurst({ testID = 'flower-burst' }: { testID?: string }) {
  const reduceMotion = useReduceMotion();

  if (reduceMotion) {
    return null;
  }

  return (
    <Animated.View pointerEvents="none" style={styles.layer} testID={testID}>
      {PETALS.map((config, index) => (
        <Flower key={index} config={config} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
  },
  petal: {
    position: 'absolute',
    marginLeft: -20,
    marginTop: -20,
  },
});
