import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/motion/reduce-motion';
import { colors } from '@/theme/colors';
import { motion } from '@/theme/motion';

const BURST_COLORS = [
  colors.accentSun,
  colors.accentBerry,
  colors.accentGrape,
  colors.accentLeaf,
  colors.accentSky,
] as const;

const PARTICLE_SIZE = 10;

interface ParticleConfig {
  x: number;
  y: number;
  dx: number;
  dy: number;
  rotation: number;
  delay: number;
  duration: number;
  color: string;
}

const PARTICLES: readonly ParticleConfig[] = Array.from(
  { length: motion.burst.particleCount },
  (_, index) => {
    const angle = (index / motion.burst.particleCount) * Math.PI * 2 - Math.PI / 2;
    const spread = 0.55 + (index % 3) * 0.2;
    const distance = motion.burst.rise * spread;
    return {
      x: 50,
      y: 40,
      dx: Math.cos(angle) * distance,
      dy: Math.abs(Math.sin(angle)) * distance * 0.9 + 18,
      rotation: 110 + index * 41,
      delay: index * 36,
      duration: motion.burst.particleDuration,
      color: BURST_COLORS[index % BURST_COLORS.length],
    };
  },
);

function Particle({ config }: { config: ParticleConfig }) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    progress.value = withDelay(
      config.delay,
      withTiming(1, {
        duration: config.duration,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [reduceMotion, progress, config]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.85, 1], [1, 1, 0]),
    transform: [
      { translateX: config.dx * progress.value },
      { translateY: -config.dy * progress.value },
      { rotate: `${config.rotation * progress.value}deg` },
    ],
  }));

  if (reduceMotion) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.particle,
        { left: `${config.x}%`, top: `${config.y}%`, backgroundColor: config.color },
        animatedStyle,
      ]}
    />
  );
}

/** One-shot confetti burst rendered with the shared motion tokens. */
export function ConfettiBurst() {
  return (
    <Animated.View pointerEvents="none" style={styles.layer} testID="confetti-burst">
      {PARTICLES.map((config, index) => (
        <Particle key={index} config={config} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
  },
  particle: {
    position: 'absolute',
    width: PARTICLE_SIZE,
    height: PARTICLE_SIZE,
    borderRadius: PARTICLE_SIZE / 2,
    marginLeft: -PARTICLE_SIZE / 2,
    marginTop: -PARTICLE_SIZE / 2,
  },
});
