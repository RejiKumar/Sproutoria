import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle } from '@shopify/react-native-skia';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/motion/reduce-motion';
import { colors } from '@/theme/colors';
import { motion } from '@/theme/motion';

const SPARKLE_COLORS = [
  colors.accentSun,
  colors.accentBerry,
  colors.accentGrape,
  colors.accentLeaf,
] as const;

function SparklePulse({ index, size }: { index: number; size: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      index * 70,
      withTiming(1, {
        duration: motion.burst.particleDuration,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [index, progress]);

  const center = size / 2;
  const radius = useDerivedValue(() => 6 + progress.value * size * 0.18);
  const opacity = useDerivedValue(() => 1 - progress.value);
  const cx = useDerivedValue(() => center + (index - 1.5) * size * 0.18);
  const cy = useDerivedValue(() => center + (index % 2 === 0 ? 1 : -1) * size * 0.1);

  return (
    <Circle
      cx={cx}
      cy={cy}
      r={radius}
      color={SPARKLE_COLORS[index % SPARKLE_COLORS.length]}
      opacity={opacity}
    />
  );
}

/**
 * Decorative Skia sparkle layer used behind celebration content. Renders null
 * while the OS Reduce Motion setting is enabled, and is purely cosmetic.
 */
export function SkiaSparkle({ size }: { size: number }) {
  const reduceMotion = useReduceMotion();

  if (reduceMotion) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.layer}>
      <Canvas style={{ width: size, height: size }}>
        {Array.from({ length: 4 }, (_, index) => (
          <SparklePulse key={index} index={index} size={size} />
        ))}
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
