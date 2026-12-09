import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';

import { PressedScale } from '@/design-system/PressedScale';
import { Text } from '@/design-system/Text';
import { StarRow } from '@/game-ui/StarRow';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface CourseTileProps {
  title: string;
  /** Secondary line such as "Level 1 • 25 minutes". */
  caption: string;
  art?: ImageSourcePropType | null;
  stars?: number;
  tone?: string;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}

/**
 * Horizontal "recommended course" card: compact gradient panel with the monster
 * illustration breaking out over the top edge, like the reference home screen.
 */
export function CourseTile({
  title,
  caption,
  art,
  stars,
  tone = palette.gameBlue,
  onPress,
  testID,
  accessibilityLabel,
}: CourseTileProps) {
  const body = (
    <View
      style={[
        styles.panel,
        { backgroundColor: hexToRgba(tone, 0.55) },
        { borderColor: hexToRgba(tone, 0.6) },
        glowStyle({ color: palette.gameBlue, radius: 12, opacity: 0.28 }),
      ]}
    >
      {art ? (
        <View pointerEvents="none" style={styles.art} testID={testID ? `${testID}-art` : undefined}>
          <Image source={art} style={styles.artImage} resizeMode="contain" />
        </View>
      ) : null}
      <View style={styles.copy}>
        <Text variant="label" style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text variant="caption" style={styles.caption} numberOfLines={1}>
          {caption}
        </Text>
        {typeof stars === 'number' ? (
          <StarRow count={stars} size={12} testID={testID ? `${testID}-stars` : undefined} />
        ) : null}
      </View>
    </View>
  );

  if (!onPress) {
    return body;
  }

  return (
    <PressedScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      onPress={onPress}
      testID={testID}
      style={styles.pressable}
    >
      {body}
    </PressedScale>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: radii.lg,
  },
  panel: {
    width: 168,
    height: 148,
    borderWidth: 1,
    paddingTop: 54,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    justifyContent: 'flex-end',
    ...glowStyle({ color: palette.gameBlue, radius: 12, opacity: 0.28 }),
  },
  art: {
    position: 'absolute',
    top: -34,
    left: -10,
    right: -10,
    height: 92,
  },
  artImage: {
    width: '100%',
    height: '100%',
  },
  copy: {
    gap: spacing.xxs,
  },
  title: {
    color: palette.gameSnow,
  },
  caption: {
    color: hexToRgba(palette.gameSnow, 0.72),
  },
});
