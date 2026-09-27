import { palette } from '@/theme/palette';

export const colors = {
  background: palette.day,
  backgroundAlt: palette.dayAlt,
  surface: palette.paper,
  surfaceMuted: palette.paperMuted,
  primary: palette.brandGreen,
  accentSky: palette.sky,
  accentSun: palette.sun,
  accentBerry: palette.berry,
  accentGrape: palette.grape,
  accentLeaf: palette.leaf,
  text: palette.ink,
  textMuted: palette.inkMuted,
  textInverse: palette.night,
  textOnBrand: palette.night,
  border: palette.hazy,
  danger: palette.dangerDeep,
  onDanger: palette.white,
} as const;

export type SemanticColor = keyof typeof colors;
