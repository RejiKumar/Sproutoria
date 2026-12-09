import { StyleSheet, View } from 'react-native';
import { Canvas, LinearGradient, RadialGradient, Rect, vec } from '@shopify/react-native-skia';

import { useLayoutSize } from '@/game-ui/useLayoutSize';
import { hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';

/**
 * Full-screen adventure-game atmosphere: a navy-to-purple vertical gradient with
 * a cool glow near the top and a warmer violet bloom at the bottom, matching the
 * golden UI reference. Purely decorative and never intercepts touches.
 */
export function SkyBackdrop({ testID = 'sky-backdrop' }: { testID?: string }) {
  const size = useLayoutSize(360, 720);

  return (
    <View pointerEvents="none" style={styles.layer} testID={testID} onLayout={size.onLayout}>
      <Canvas style={styles.canvas}>
        <Rect x={0} y={0} width={size.width} height={size.height}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(0, size.height)}
            colors={[palette.gameNavyLight, palette.gameNavy, palette.gamePurple, palette.gameDeep]}
            positions={[0, 0.38, 0.74, 1]}
          />
        </Rect>
        <Rect x={0} y={0} width={size.width} height={size.height}>
          <RadialGradient
            c={vec(size.width / 2, size.height * 0.04)}
            r={size.width * 0.95}
            colors={[
              hexToRgba(palette.gameGlow, 0.5),
              hexToRgba(palette.gameBlueBright, 0.14),
              hexToRgba(palette.gameAbyss, 0),
            ]}
            positions={[0, 0.5, 1]}
          />
        </Rect>
        <Rect x={0} y={0} width={size.width} height={size.height}>
          <RadialGradient
            c={vec(size.width * 0.18, size.height * 0.84)}
            r={size.width * 0.8}
            colors={[
              hexToRgba(palette.gameMagenta, 0.45),
              hexToRgba(palette.gameViolet, 0.14),
              hexToRgba(palette.gameDeep, 0),
            ]}
            positions={[0, 0.55, 1]}
          />
        </Rect>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
  },
  canvas: {
    flex: 1,
  },
});
