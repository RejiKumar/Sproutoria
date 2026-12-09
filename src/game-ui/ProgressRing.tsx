import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/motion/reduce-motion';
import { motion } from '@/theme/motion';

export interface ProgressRingProps {
  /** Progress fraction between 0 and 1. */
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  testID?: string;
}

/**
 * Circular progress ring drawn with a Skia arc. The arc sweeps in gently from
 * empty to the current value (respecting Reduce Motion) and children render
 * centered inside the ring.
 */
export function ProgressRing({
  progress: rawProgress,
  size = 64,
  strokeWidth = 6,
  color,
  trackColor,
  testID,
  children,
}: React.PropsWithChildren<ProgressRingProps>) {
  const reduceMotion = useReduceMotion();
  const progress = Math.max(0, Math.min(1, rawProgress));
  const path = useMemo(() => {
    const inset = strokeWidth / 2;
    const rect = {
      x: inset,
      y: inset,
      width: size - strokeWidth,
      height: size - strokeWidth,
    };
    const created = Skia.Path.Make();
    created.addArc(rect, -90, 360);
    return created;
  }, [size, strokeWidth]);

  const sweepEnd = useSharedValue(reduceMotion ? progress : 0);

  useEffect(() => {
    if (reduceMotion) {
      sweepEnd.value = progress;
      return;
    }
    sweepEnd.value = withTiming(progress, {
      duration: motion.ring.duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, reduceMotion, sweepEnd]);

  const innerRadius = (size - strokeWidth) / 2;

  return (
    <View
      testID={testID}
      style={[styles.wrapper, { width: size, height: size }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
    >
      <Canvas style={{ width: size, height: size }}>
        <Circle cx={size / 2} cy={size / 2} r={innerRadius} color={trackColor} />
        <Path
          path={path}
          start={0}
          end={sweepEnd}
          color={color}
          style="stroke"
          strokeWidth={strokeWidth}
          strokeCap="round"
        />
      </Canvas>
      {children ? (
        <View style={styles.center} pointerEvents="none">
          {children}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
