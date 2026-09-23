import { palette } from '@/theme/palette';

export const colors = {
  background: palette.night,
  backgroundAlt: palette.atmosphere,
  surface: palette.surface,
  surfaceMuted: palette.surfaceMuted,
  primary: palette.brandGreen,
  accentSky: palette.sky,
  accentSun: palette.sun,
  accentBerry: palette.berry,
  accentGrape: palette.grape,
  accentLeaf: palette.leaf,
  text: palette.text,
  textMuted: palette.textMuted,
  textInverse: palette.night,
  textOnBrand: palette.night,
  border: palette.border,
  danger: palette.danger,
  onDanger: palette.night,
} as const;

export type SemanticColor = keyof typeof colors;
