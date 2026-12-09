import { StyleSheet, Text as RNText, View } from 'react-native';

import { PressedScale } from '@/design-system/PressedScale';
import { Text } from '@/design-system/Text';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

const BADGES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export interface AnswerButtonProps {
  label: string;
  /** A big picture clue shown before the label (pre-reader mode). */
  glyph?: string | null;
  /** Hide the A/B/C badge, which means nothing to a child who cannot read letters yet. */
  hideBadge?: boolean;
  /** Position index, used for the A/B/C badge like the reference answer tiles. */
  index?: number;
  selected?: boolean;
  disabled?: boolean;
  /** Trailing accessory such as a sequence position or selection tick. */
  trailing?: string | null;
  trailingTestID?: string;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
  accessibilityState?: { selected?: boolean; disabled?: boolean };
}

/**
 * Big rounded gradient answer tile. This is a game control, not a Material
 * button: full-width, layered gradient fill, lettered badge, and a soft outer
 * glow that intensifies while the answer is selected.
 */
export function AnswerButton({
  label,
  glyph,
  hideBadge = false,
  index,
  selected = false,
  disabled = false,
  trailing,
  trailingTestID,
  onPress,
  testID,
  accessibilityLabel,
  accessibilityState,
}: AnswerButtonProps) {
  const badge =
    !hideBadge && typeof index === 'number' ? (BADGES[index] ?? String(index + 1)) : null;
  const tone = selected ? palette.gameGold : palette.gameBlue;

  return (
    <PressedScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled, ...accessibilityState }}
      disabled={disabled || !onPress}
      onPress={onPress}
      testID={testID}
      style={styles.pressable}
    >
      <View
        style={[
          styles.tile,
          selected ? styles.tileSelected : styles.tileIdle,
          { borderColor: hexToRgba(tone, selected ? 0.95 : 0.5) },
          glowStyle({ color: tone, radius: 16, opacity: selected ? 0.5 : 0.2 }),
        ]}
      >
        {badge ? (
          <View
            style={[
              styles.badge,
              { backgroundColor: hexToRgba(palette.gameAbyss, 0.72) },
              selected ? { borderColor: palette.gameSnow } : null,
            ]}
          >
            <RNText style={styles.badgeText}>{badge}</RNText>
          </View>
        ) : null}
        {glyph ? (
          <RNText style={styles.glyph} accessibilityElementsHidden importantForAccessibility="no">
            {glyph}
          </RNText>
        ) : null}
        <Text variant="heading" style={[styles.label, selected ? styles.labelSelected : undefined]}>
          {label}
        </Text>
        {trailing ? (
          <View
            style={[styles.trailing, { backgroundColor: hexToRgba(palette.gameSnow, 0.9) }]}
            testID={trailingTestID}
          >
            <RNText style={styles.trailingText}>{trailing}</RNText>
          </View>
        ) : null}
      </View>
    </PressedScale>
  );
}

const styles = StyleSheet.create({
  pressable: {
    // Height comes from the content. `flex: 1` here made the tiles collapse on top of each other
    // when the hint opened and the layout changed. `minWidth: 0` lets a long label wrap in its cell.
    minWidth: 0,
    flexShrink: 1,
    alignSelf: 'stretch',
    borderRadius: radii.lg,
  },
  tile: {
    minHeight: 68,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    // `stretch` so the tile grows with a multi-line label instead of clipping it against the badge.
    alignItems: 'stretch',
    gap: spacing.sm,
  },
  /** Solid layered fills keep the game look without a Skia surface per button. */
  tileIdle: {
    backgroundColor: palette.gamePurple,
  },
  tileSelected: {
    backgroundColor: palette.gameGold,
  },
  badge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: hexToRgba(palette.gameSnow, 0.35),
    alignItems: 'center',
    justifyContent: 'center',
    // Stays vertically centred next to a label that wraps onto several lines.
    alignSelf: 'center',
  },
  badgeText: {
    color: palette.gameSnow,
    fontSize: 13,
    fontWeight: '800',
  },
  glyph: { fontSize: 40, lineHeight: 48, alignSelf: 'center' },
  label: {
    flex: 1,
    // Required for wrapping: a flex child keeps its min-content width unless this is cleared.
    minWidth: 0,
    flexShrink: 1,
    color: palette.gameSnow,
  },
  labelSelected: {
    color: palette.gamePurple,
  },
  trailing: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  trailingText: {
    color: palette.gamePurple,
    fontSize: 12,
    fontWeight: '800',
  },
});
