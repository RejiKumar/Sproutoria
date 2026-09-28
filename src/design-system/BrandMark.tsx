import { StyleSheet, View } from 'react-native';

import { Text } from '@/design-system/Text';
import { brand } from '@/theme/brand';
import { colors } from '@/theme/colors';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export type BrandMarkSize = 'compact' | 'full';

export interface BrandMarkProps {
  /**
   * `full` renders the product name and the tagline and belongs in a header with room for both.
   * `compact` renders the wordmark alone for a narrow slot, so that slot never needs an ellipsis.
   */
  size?: BrandMarkSize;
  /** Renders the tagline. Ignored when `size` is `compact`. */
  tagline?: boolean;
  testID?: string;
}

/**
 * The product name, read from the single brand source. A screen that needs the app's name uses this
 * instead of writing it, so the brand is changed in one place and can never disagree with itself.
 */
export function BrandMark({
  size = 'full',
  tagline = false,
  testID = 'brand-mark',
}: BrandMarkProps) {
  const compact = size === 'compact';
  return (
    <View style={[styles.root, compact && styles.rootCompact]} testID={testID}>
      <View style={[styles.seed, compact && styles.seedCompact]}>
        <View
          pointerEvents="none"
          style={[
            styles.seedGlow,
            glowStyle({ color: colors.placeFlourished, radius: 12, opacity: 0.4 }),
          ]}
        />
        <Text style={styles.seedGlyph}>{brand.seedGlyph}</Text>
      </View>
      <View style={styles.text}>
        <Text
          variant={compact ? 'label' : 'title'}
          style={[styles.name, compact && styles.nameCompact]}
          testID="brand-name"
        >
          {compact ? brand.wordmark : brand.name}
        </Text>
        {tagline && !compact ? (
          <Text variant="caption" color="textMuted" style={styles.tagline} testID="brand-tagline">
            {brand.tagline}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rootCompact: {
    gap: spacing.xs,
  },
  seed: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hexToRgba(palette.gameDeep, 0.6),
    borderWidth: 1,
    borderColor: hexToRgba(colors.placeFlourished, 0.4),
    overflow: 'hidden',
  },
  seedCompact: {
    width: 32,
    height: 32,
  },
  seedGlow: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: radii.pill,
  },
  seedGlyph: {
    fontSize: 22,
  },
  text: {
    flexShrink: 1,
    gap: 2,
  },
  name: {
    color: palette.gameSnow,
  },
  nameCompact: {
    letterSpacing: 1.2,
  },
  tagline: {
    color: hexToRgba(palette.gameSnow, 0.62),
  },
});
