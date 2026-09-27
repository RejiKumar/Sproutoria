import type { ViewStyle } from 'react-native';

export interface GlowStyle {
  color: string;
  radius?: number;
  opacity?: number;
  /** Android fallback shadow elevation relevant for elevated cards. */
  elevation?: number;
}

export function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  const full = normalized.length === 3 ? normalized.replace(/(.)/g, '$1$1') : normalized;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Colorful outer glow for rounded game cards and nodes. Combines the native
 * shadow props (Android fallback) with `boxShadow` (New Architecture) for a
 * tinted halo on both platforms.
 */
export function glowStyle({
  color,
  radius = 16,
  opacity = 0.5,
  elevation = 6,
}: GlowStyle): ViewStyle {
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: opacity,
    shadowRadius: radius,
    elevation,
    boxShadow: [
      {
        color: hexToRgba(color, opacity),
        offsetX: 0,
        offsetY: 0,
        blurRadius: radius,
      },
    ],
  };
}
