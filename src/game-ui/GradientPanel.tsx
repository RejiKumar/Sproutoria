import { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Canvas, LinearGradient, Rect, vec } from '@shopify/react-native-skia';

import { useLayoutSize } from '@/game-ui/useLayoutSize';
import { radii } from '@/theme/radii';

export interface GradientPanelProps {
  /** Gradient stops, top to bottom. */
  stops: readonly string[];
  positions?: readonly number[];
  /** Corner radius; defaults to `radii.xl` like the reference game cards. */
  radius?: number;
  /** Optional tilt so the gradient runs diagonally instead of straight down. */
  diagonal?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Rounded panel filled with a Skia linear gradient. Children render on top of
 * the gradient, so game cards keep their layered depth and rounded clipping.
 */
export function GradientPanel({
  children,
  stops,
  positions,
  radius = radii.xl,
  diagonal = false,
  style,
  testID,
}: PropsWithChildren<GradientPanelProps>) {
  const size = useLayoutSize();

  return (
    <View
      testID={testID}
      onLayout={size.onLayout}
      style={[styles.clip, { borderRadius: radius }, style]}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <Rect x={0} y={0} width={size.width} height={size.height}>
          <LinearGradient
            start={vec(0, 0)}
            end={diagonal ? vec(size.width, size.height) : vec(0, size.height)}
            colors={stops as string[]}
            positions={positions as number[] | undefined}
          />
        </Rect>
      </Canvas>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
});
