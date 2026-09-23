import { colors, type SemanticColor } from '@/theme/colors';

export const ACCENT_KEYS: SemanticColor[] = [
  'accentSky',
  'accentSun',
  'accentBerry',
  'accentGrape',
  'accentLeaf',
];

export function pickAccent(seed: string | number): SemanticColor {
  const source = String(seed);
  let hash = 0;
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) >>> 0;
  }
  return ACCENT_KEYS[hash % ACCENT_KEYS.length];
}

export function accentColor(seed: string | number): string {
  return colors[pickAccent(seed)];
}
