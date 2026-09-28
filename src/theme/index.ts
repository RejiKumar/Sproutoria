import { accentColor, pickAccent } from '@/theme/accent';
import { brand } from '@/theme/brand';
import { colors } from '@/theme/colors';
import { motion } from '@/theme/motion';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export const theme = {
  brand,
  colors,
  palette,
  spacing,
  radii,
  typography,
  motion,
} as const;

export { pickAccent, accentColor };
export { brand } from '@/theme/brand';
export type { Brand } from '@/theme/brand';
export { placeStages, placeSurfaceColor } from '@/theme/colors';
export type { SemanticColor, PlaceStage } from '@/theme/colors';
export type { PaletteColor } from '@/theme/palette';
export type { RadiusToken } from '@/theme/radii';
export type { SpacingToken } from '@/theme/spacing';
export type { TypographyVariant, TextStyleShape } from '@/theme/typography';
