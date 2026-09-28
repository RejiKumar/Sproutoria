import { describe, expect, it } from '@jest/globals';

import { theme, accentColor, pickAccent } from '@/theme';
import { colors, placeStageColors, placeStages, placeSurfaceColor } from '@/theme/colors';
import type { PlaceStage } from '@/theme/colors';
import { ACCENT_KEYS } from '@/theme/accent';

const HEX_COLOR = /^#([0-9a-fA-F]{6})$/;

function channel(value: string): number {
  const parsed = parseInt(value, 16);
  return parsed / 255;
}

function linearize(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const r = linearize(channel(hex.slice(1, 3)));
  const g = linearize(channel(hex.slice(3, 5)));
  const b = linearize(channel(hex.slice(5, 7)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const light = Math.max(luminance(a), luminance(b));
  const dark = Math.min(luminance(a), luminance(b));
  return (light + 0.05) / (dark + 0.05);
}

describe('design tokens', () => {
  it('defines the full semantic color set as hex colors', () => {
    const expectedKeys = [
      'background',
      'backgroundAlt',
      'surface',
      'surfaceMuted',
      'primary',
      'accentSky',
      'accentSun',
      'accentBerry',
      'accentGrape',
      'accentLeaf',
      'text',
      'textMuted',
      'textInverse',
      'textOnBrand',
      'border',
      'danger',
      'onDanger',
      'placeDormant',
      'placeGrowing',
      'placeFlourished',
      'growth',
      'discovery',
      'creation',
      'lockedSurface',
      'gatedSurface',
    ];
    expect(Object.keys(colors).sort()).toEqual(expectedKeys.sort());
    for (const value of Object.values(colors)) {
      expect(value).toMatch(HEX_COLOR);
    }
    expect(colors.primary).not.toBe(colors.danger);
  });

  it('keeps text readable on the dark atmosphere and surfaces', () => {
    expect(contrast(colors.text, colors.background)).toBeGreaterThanOrEqual(7);
    expect(contrast(colors.text, colors.backgroundAlt)).toBeGreaterThanOrEqual(7);
    expect(contrast(colors.textMuted, colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.text, colors.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps interactive token pairs distinguishable', () => {
    expect(contrast(colors.textOnBrand, colors.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.textInverse, colors.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.danger, colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.onDanger, colors.danger)).toBeGreaterThanOrEqual(4.5);
  });

  it('exposes an ordered, positive spacing scale with a responsive cap', () => {
    expect(theme.spacing.xxs).toBeGreaterThan(0);
    expect(theme.spacing.xs).toBeGreaterThan(theme.spacing.xxs);
    expect(theme.spacing.sm).toBeGreaterThan(theme.spacing.xs);
    expect(theme.spacing.md).toBeGreaterThan(theme.spacing.sm);
    expect(theme.spacing.lg).toBeGreaterThan(theme.spacing.md);
    expect(theme.spacing.xl).toBeGreaterThan(theme.spacing.lg);
    expect(theme.spacing.xxl).toBeGreaterThan(theme.spacing.xl);
    expect(theme.spacing.maxWidth).toBeGreaterThanOrEqual(320);
  });

  it('exposes increasing radii for colorful rounded cards', () => {
    expect(theme.radii.sm).toBeGreaterThan(0);
    expect(theme.radii.md).toBeGreaterThan(theme.radii.sm);
    expect(theme.radii.lg).toBeGreaterThan(theme.radii.md);
    expect(theme.radii.xl).toBeGreaterThan(theme.radii.lg);
    expect(theme.radii.pill).toBeGreaterThanOrEqual(theme.radii.xl);
  });

  it('exposes a full typography variant set', () => {
    const variants = Object.keys(theme.typography).sort();
    expect(variants).toEqual(['body', 'caption', 'heading', 'label', 'title'].sort());
    for (const variant of Object.values(theme.typography)) {
      expect(variant.fontSize).toBeGreaterThan(0);
      expect(variant.lineHeight).toBeGreaterThanOrEqual(variant.fontSize);
      expect(variant.fontWeight).toMatch(/^(400|500|600|700|800)$/);
    }
    expect(theme.typography.title.fontSize).toBeGreaterThan(theme.typography.caption.fontSize);
  });

  it('exposes motion presets for press and transitions', () => {
    expect(theme.motion.press.scale).toBeGreaterThan(0);
    expect(theme.motion.press.scale).toBeLessThan(1);
    expect(theme.motion.press.duration).toBeGreaterThan(0);
    expect(theme.motion.transition.duration).toBeGreaterThan(0);
  });

  it('picks deterministic avatars from the accent palette', () => {
    for (const seed of ['slot0', 'slot1', 'slot2', 'sprout-flower']) {
      expect(ACCENT_KEYS).toContain(pickAccent(seed));
      expect(pickAccent(seed)).toBe(pickAccent(seed));
      expect(accentColor(seed)).toBe(colors[pickAccent(seed)]);
    }
  });
});

describe('Sproutoria world surface roles', () => {
  const worldKeys = [
    'placeDormant',
    'placeGrowing',
    'placeFlourished',
    'growth',
    'discovery',
    'creation',
    'lockedSurface',
    'gatedSurface',
  ] as const satisfies readonly (keyof typeof colors)[];

  it('defines every world role as a hex colour', () => {
    for (const key of worldKeys) {
      expect(colors[key]).toMatch(HEX_COLOR);
    }
  });

  it('resolves each place stage to its own token role', () => {
    expect(placeStages).toEqual(['dormant', 'growing', 'flourished']);
    const resolved = placeStages.map((stage) => placeSurfaceColor(stage));
    expect(new Set(resolved).size).toBe(placeStages.length);
    expect(resolved).toEqual(placeStages.map((stage) => placeStageColors[stage]));
  });

  it('keeps every place stage distinguishable from the background', () => {
    for (const stage of placeStages) {
      expect(contrast(placeSurfaceColor(stage), colors.background)).toBeGreaterThanOrEqual(1.4);
    }
  });

  it('keeps loop accents readable on the dark atmosphere', () => {
    expect(contrast(colors.growth, colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.discovery, colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.creation, colors.background)).toBeGreaterThanOrEqual(4.5);
  });

  it('does not reuse the locked colour for an accessible place stage', () => {
    for (const stage of placeStages) {
      expect(placeSurfaceColor(stage)).not.toBe(colors.lockedSurface);
    }
  });

  it('resolves only declared stages', () => {
    expect(() => placeSurfaceColor('unknown' as PlaceStage)).toThrow();
  });
});
