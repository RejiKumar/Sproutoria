import { palette } from '@/theme/palette';

/**
 * Semantic surface + text tokens for the dark adventure-game look. Values are
 * sampled from the golden UI reference: navy panels over a blue-to-purple
 * atmosphere, bright white text, and a soft blue edge glow.
 *
 * The world roles at the bottom are Sproutoria's. They exist so a place's look is a token
 * decision rather than a screen decision: adding a world location must never require adding a colour
 * literal to a screen. Every one of them is also paired with text or shape at the call site, because
 * colour is never the only signal for a locked or gated place.
 */
export const colors = {
  background: palette.gameAbyss,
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
  // Bright enough that muted captions still clear WCAG AA on the muted surface (#3C5C94, 4.6:1).
  textMuted: '#CAD7FB',
  textInverse: palette.night,
  textOnBrand: palette.night,
  border: '#3C4E85',
  danger: palette.danger,
  onDanger: palette.night,

  /**
   * A place's surface as it develops. These are ordered, not interchangeable: a surface picks
   * exactly one stage, and the stage a child sees is derived from progression rather than stored.
   */
  placeDormant: palette.sproutStone,
  placeGrowing: palette.sproutEmber,
  placeFlourished: palette.sproutMeadow,

  /** The three halves of the loop, used to tint a destination by what it is for. */
  growth: palette.sproutMeadowSoft,
  discovery: palette.sproutPondSoft,
  creation: palette.sproutBlossomSoft,

  /** Unreachable states. Always rendered with a label or icon as well as this colour. */
  lockedSurface: palette.sproutStoneSoft,
  gatedSurface: palette.sproutEmberSoft,
} as const;

export type SemanticColor = keyof typeof colors;

/**
 * Place development stages, in growth order. A screen maps a derived stage to a colour through
 * `placeSurfaceColor` rather than indexing an array, so adding a stage cannot silently repaint the
 * existing ones.
 */
export const placeStages = ['dormant', 'growing', 'flourished'] as const;

export type PlaceStage = (typeof placeStages)[number];

const placeStageColors: Record<PlaceStage, string> = {
  dormant: colors.placeDormant,
  growing: colors.placeGrowing,
  flourished: colors.placeFlourished,
};

export { placeStageColors };

/**
 * Resolve a place's development stage to its token colour.
 *
 * An undeclared stage throws rather than resolving to `undefined`. TypeScript rejects one at compile
 * time, but authored data is not type-safe at runtime, and a place that silently resolves to no
 * colour is invisible to the child. Failing loudly is the better outcome.
 */
export function placeSurfaceColor(stage: PlaceStage): string {
  const resolved = placeStageColors[stage];
  if (resolved === undefined) {
    throw new Error(`Unknown place stage: ${String(stage)}`);
  }
  return resolved;
}
