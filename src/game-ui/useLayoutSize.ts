import { useCallback, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

export interface LayoutSize {
  width: number;
  height: number;
  onLayout: (event: LayoutChangeEvent) => void;
}

/** Measures a view so Skia shaders can be drawn in real pixel coordinates. */
export function useLayoutSize(fallbackWidth = 240, fallbackHeight = 240): LayoutSize {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === width && current.height === height ? current : { width, height },
    );
  }, []);

  return {
    width: size.width > 0 ? size.width : fallbackWidth,
    height: size.height > 0 ? size.height : fallbackHeight,
    onLayout,
  };
}
