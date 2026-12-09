import { describe, expect, it } from '@jest/globals';

import {
  contrastRatio,
  isHexColor,
  passesContrast,
  relativeLuminance,
  WCAG_AA,
} from '@/a11y/contrast';
import { colors } from '@/theme/colors';
import { palette } from '@/theme/palette';

describe('contrast helpers', () => {
  it('computes the canonical extremes', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('is order-agnostic and rejects non-hex input', () => {
    expect(contrastRatio('#F6F3FA', '#101A33')).toBeCloseTo(contrastRatio('#101A33', '#F6F3FA'), 6);
    expect(() => relativeLuminance('rgb(0,0,0)')).toThrow();
    expect(isHexColor('#FFF')).toBe(false);
    expect(isHexColor('#F6F3FA')).toBe(true);
  });

  it('ranks a lighter foreground above the body-text floor', () => {
    expect(passesContrast(colors.text, colors.background)).toBe(true);
    expect(contrastRatio(colors.text, colors.background)).toBeGreaterThanOrEqual(WCAG_AA.bodyText);
  });
});

/**
 * Every pair a screen is allowed to set as text-on-surface. Each uses the exact token values, so a
 * palette edit that dips under the floor fails here rather than reaching a device.
 */
const BODY_TEXT_PAIRS: { name: string; fg: string; bg: string }[] = [
  { name: 'text on background', fg: colors.text, bg: colors.background },
  { name: 'text on backgroundAlt', fg: colors.text, bg: colors.backgroundAlt },
  { name: 'text on surface', fg: colors.text, bg: colors.surface },
  { name: 'text on surfaceMuted', fg: colors.text, bg: colors.surfaceMuted },
  { name: 'textMuted on surface', fg: colors.textMuted, bg: colors.surface },
  { name: 'textMuted on surfaceMuted', fg: colors.textMuted, bg: colors.surfaceMuted },
  { name: 'textMuted on backgroundAlt', fg: colors.textMuted, bg: colors.backgroundAlt },
  { name: 'textOnBrand on primary', fg: colors.textOnBrand, bg: colors.primary },
  { name: 'textOnBrand on accentLeaf', fg: colors.textOnBrand, bg: colors.accentLeaf },
  { name: 'textInverse on accentSun', fg: colors.textInverse, bg: colors.accentSun },
  { name: 'onDanger on danger', fg: colors.onDanger, bg: colors.danger },
  { name: 'gameSnow on gameAbyss', fg: palette.gameSnow, bg: palette.gameAbyss },
  { name: 'gameSnow on gameDeep', fg: palette.gameSnow, bg: palette.gameDeep },
  { name: 'gameSnow on gameNavyLight', fg: palette.gameSnow, bg: palette.gameNavyLight },
  { name: 'gameSnow on gameSteel', fg: palette.gameSnow, bg: palette.gameSteel },
  { name: 'gameGold on gameDeep', fg: palette.gameGold, bg: palette.gameDeep },
  { name: 'gold on night', fg: palette.gold, bg: palette.night },
];

describe('token contrast floors (WCAG AA body text)', () => {
  it.each(BODY_TEXT_PAIRS)('$name clears 4.5:1', ({ fg, bg }) => {
    expect(passesContrast(fg, bg, WCAG_AA.bodyText)).toBe(true);
  });
});

/**
 * When a screen needs a label in a marching colour, the token floor is large-text (3:1) rather than
 * body text. These are the accent-on-dark pairs the world uses for big glyphs and place stages.
 */
const LARGE_TEXT_PAIRS: { name: string; fg: string; bg: string }[] = [
  { name: 'accentSky on night', fg: palette.sky, bg: palette.night },
  { name: 'placeGrowing on surface', fg: colors.placeGrowing, bg: colors.surface },
  { name: 'placeFlourished on surface', fg: colors.placeFlourished, bg: colors.surface },
];

describe('token large-text floors (WCAG AA)', () => {
  it.each(LARGE_TEXT_PAIRS)('$name clears 3:1', ({ fg, bg }) => {
    expect(passesContrast(fg, bg, WCAG_AA.largeText)).toBe(true);
  });
});
