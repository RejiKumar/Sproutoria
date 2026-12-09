import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/design-system/Text';
import { useReduceMotion } from '@/motion/reduce-motion';
import type { QuestionAnimation } from '@/data/model/content';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

/** Largest group the stage draws; keeps every animation readable on a small phone. */
export const MAX_ANIMATED_ITEMS = 12;

const STAGGER_MS = 280;

function clampCount(value: number | undefined, fallback: number): number {
  const n = Number.isFinite(value) ? Math.floor(value as number) : fallback;
  return Math.max(1, Math.min(MAX_ANIMATED_ITEMS, n));
}

/**
 * Describes what an animation shows, for screen readers, so the picture is never the only way to
 * get the information.
 */
export function describeAnimation(animation: QuestionAnimation): string {
  const count = clampCount(animation.count, 1);
  switch (animation.kind) {
    case 'pop-in':
      return `${count} ${animation.emoji} appear one at a time`;
    case 'fly-away':
      return `${count} ${animation.emoji}, then ${clampCount(animation.away, 1)} fly away`;
    case 'pulse-sequence':
      return `A pattern of ${(animation.sequence ?? [animation.emoji]).join(' ')}`;
    default:
      return `A bouncing ${animation.emoji}`;
  }
}

function PopItem({ emoji, index, still }: { emoji: string; index: number; still: boolean }) {
  const scale = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) {
      return;
    }
    scale.value = withDelay(index * STAGGER_MS, withSpring(1, { damping: 8, stiffness: 160 }));
    return () => cancelAnimation(scale);
  }, [index, scale, still]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={style}>
      <Text style={styles.item}>{emoji}</Text>
    </Animated.View>
  );
}

function FlyItem({
  emoji,
  index,
  leaves,
  still,
}: {
  emoji: string;
  index: number;
  leaves: boolean;
  still: boolean;
}) {
  const lift = useSharedValue(0);
  useEffect(() => {
    if (still || !leaves) {
      return;
    }
    lift.value = withDelay(
      900 + index * 350,
      withTiming(1, { duration: 900, easing: Easing.in(Easing.cubic) }),
    );
    return () => cancelAnimation(lift);
  }, [index, leaves, lift, still]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - lift.value,
    transform: [{ translateY: -90 * lift.value }, { scale: 1 - 0.4 * lift.value }],
  }));
  return (
    <Animated.View style={style}>
      <Text style={styles.item}>{emoji}</Text>
    </Animated.View>
  );
}

function PulseItem({
  emoji,
  index,
  total,
  still,
}: {
  emoji: string;
  index: number;
  total: number;
  still: boolean;
}) {
  const glow = useSharedValue(still ? 1 : 0.45);
  useEffect(() => {
    if (still) {
      return;
    }
    const cycle = total * 450;
    glow.value = withRepeat(
      withSequence(
        withDelay(index * 450, withTiming(1, { duration: 200 })),
        withTiming(0.45, { duration: 250 }),
        withTiming(0.45, { duration: Math.max(0, cycle - index * 450 - 450) }),
      ),
      -1,
    );
    return () => cancelAnimation(glow);
  }, [index, total, glow, still]);
  const style = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: 0.85 + 0.3 * glow.value }],
  }));
  return (
    <Animated.View style={style}>
      <Text style={styles.item}>{emoji}</Text>
    </Animated.View>
  );
}

function BounceItem({ emoji, still }: { emoji: string; still: boolean }) {
  const y = useSharedValue(0);
  useEffect(() => {
    if (still) {
      return;
    }
    y.value = withRepeat(
      withSequence(
        withTiming(-18, { duration: 450, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 450, easing: Easing.in(Easing.quad) }),
      ),
      -1,
    );
    return () => cancelAnimation(y);
  }, [y, still]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View style={style}>
      <Text style={styles.itemLarge}>{emoji}</Text>
    </Animated.View>
  );
}

/**
 * A short looping scene above a question: objects pop in to be counted, fly away to be taken off,
 * light up in order to show a pattern, or bounce. It adds meaning to the prompt and never replaces
 * it, and it holds still when the device asks for reduced motion.
 */
export function AnimatedVisual({ animation }: { animation: QuestionAnimation }) {
  const reduceMotion = useReduceMotion();
  const still = reduceMotion;
  const count = clampCount(animation.count, 3);
  const items = Array.from({ length: count }, (_, i) => i);

  let body;
  if (animation.kind === 'pop-in') {
    body = items.map((i) => <PopItem key={i} emoji={animation.emoji} index={i} still={still} />);
  } else if (animation.kind === 'fly-away') {
    const away = Math.min(count, clampCount(animation.away, 1));
    body = items.map((i) => (
      <FlyItem key={i} emoji={animation.emoji} index={i} leaves={i >= count - away} still={still} />
    ));
  } else if (animation.kind === 'pulse-sequence') {
    const seq = (animation.sequence?.length ? animation.sequence : [animation.emoji]).slice(
      0,
      MAX_ANIMATED_ITEMS,
    );
    body = seq.map((emoji, i) => (
      <PulseItem key={`${i}-${emoji}`} emoji={emoji} index={i} total={seq.length} still={still} />
    ));
  } else {
    body = <BounceItem emoji={animation.emoji} still={still} />;
  }

  return (
    <View
      style={styles.stage}
      accessibilityRole="image"
      accessibilityLabel={describeAnimation(animation)}
      testID="question-animation"
    >
      <View style={styles.row}>{body}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignSelf: 'center',
    minHeight: 112,
    maxWidth: '100%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  // An explicit line height: without one Android clips the top and bottom of emoji glyphs.
  item: { fontSize: 34, lineHeight: 48, paddingVertical: 2, includeFontPadding: false },
  itemLarge: { fontSize: 56, lineHeight: 76, paddingVertical: 2, includeFontPadding: false },
});
