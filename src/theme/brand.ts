/**
 * Single source of truth for the visible brand.
 *
 * The product a child sees is Sproutoria. The identifiers the platform depends on are a different
 * thing and are deliberately *not* here: the Android package stays `com.wondersprout.app`, the
 * Firebase project stays `wondersprout-759a5`, and persisted storage keys keep their `wondersprout/`
 * prefix. Renaming any of those would invalidate installed builds and existing local data for no
 * child-visible gain, so it is a separate change with its own migration plan.
 *
 * Every screen reads the name from here. A screen that hard-codes a product name is a bug.
 */
export const brand = {
  /** Visible product name. */
  name: 'Sproutoria',
  /** Tagline shown wherever a surface supports one. */
  tagline: 'Learn. Explore. Create. Grow.',
  /**
   * Compact wordmark for constrained slots such as a launch surface. The full name is preferred
   * wherever there is room; this exists so a narrow slot never needs an ellipsis.
   */
  wordmark: 'SPROUTORIA',
  /** Glyph shown as the sprout seed, the product's own visual signature. */
  seedGlyph: '🌱',
} as const;

export type Brand = typeof brand;
