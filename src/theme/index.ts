import { accentColor, pickAccent } from '@/theme/accent';
import { colors } from '@/theme/colors';
import { motion } from '@/theme/motion';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export const theme = {
  colors,
  palette,
  spacing,
  radii,
  typography,
  motion,
} as const;

export { pickAccent, accentColor };
export type { SemanticColor } from '@/theme/colors';
export type { PaletteColor } from '@/theme/palette';
export type { RadiusToken } from '@/theme/radii';
export type { SpacingToken } from '@/theme/spacing';
export type { TypographyVariant, TextStyleShape } from '@/theme/typography';
