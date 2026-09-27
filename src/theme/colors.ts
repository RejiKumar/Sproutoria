import { palette } from '@/theme/palette';

/**
 * Semantic surface + text tokens for the dark adventure-game look. Values are
 * sampled from the golden UI reference: navy panels over a blue-to-purple
 * atmosphere, bright white text, and a soft blue edge glow.
 */
export const colors = {
  background: palette.gameNavy,
  backgroundAlt: palette.gameDeep,
  surface: palette.gameNavyLight,
  surfaceMuted: palette.gameSteel,
  primary: palette.brandGreen,
  accentSky: palette.sky,
  accentSun: palette.sun,
  accentBerry: palette.berry,
  accentGrape: palette.grape,
  accentLeaf: palette.leaf,
  text: palette.gameSnow,
  textMuted: '#A9B6DC',
  textInverse: palette.night,
  textOnBrand: palette.night,
  border: '#3C4E85',
  danger: palette.danger,
  onDanger: palette.night,
} as const;

export type SemanticColor = keyof typeof colors;
