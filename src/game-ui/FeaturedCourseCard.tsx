import { Image, StyleSheet, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import { PressedScale } from '@/design-system/PressedScale';
import { Text } from '@/design-system/Text';
import { ProgressRing } from '@/game-ui/ProgressRing';
import { GradientPanel } from '@/game-ui/GradientPanel';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface FeaturedCourseCardProps {
  title: string;
  subtitle?: string;
  /** Completion fraction between 0 and 1. */
  progress: number;
  art?: ImageSourcePropType | null;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}

/**
 * Hero "continue where you left off" card: blue gradient at the top fading into
 * a darker purple illustrated base, with a big circular continue control and a
 * progress ring around the completion percentage.
 */
export function FeaturedCourseCard({
  title,
  subtitle,
  progress,
  art,
  onPress,
  testID,
  accessibilityLabel,
}: FeaturedCourseCardProps) {
  const percent = Math.max(0, Math.min(100, Math.round(progress * 100)));

  const body = (
    <GradientPanel
      radius={radii.xl + 6}
      testID={testID ? `${testID}-panel` : undefined}
      stops={[palette.gameBlue, palette.gameNavy, palette.gamePurple, palette.gameDeep]}
      positions={[0, 0.42, 0.78, 1]}
      style={styles.panel}
    >
      <View style={styles.topRow}>
        <View style={styles.headings}>
          <Text variant="title" style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <ProgressRing
          progress={progress}
          size={64}
          strokeWidth={7}
          color={palette.gameGold}
          trackColor={hexToRgba(palette.gameSnow, 0.22)}
          testID="featured-progress-ring"
        >
          <Text variant="label" style={styles.percent}>
            {percent}%
          </Text>
        </ProgressRing>
        <View style={styles.continue} testID="featured-continue">
          <Text variant="heading" style={styles.continueArrow}>
            →
          </Text>
        </View>
      </View>
      {art ? (
        <View pointerEvents="none" style={styles.art} testID="featured-art">
          <Image source={art} style={styles.artImage} resizeMode="contain" />
        </View>
      ) : null}
    </GradientPanel>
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
    borderRadius: radii.xl + 6,
  },
  panel: {
    borderRadius: radii.xl + 6,
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameBlueBright, 0.28),
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    minHeight: 232,
    justifyContent: 'space-between',
    ...glowStyle({ color: palette.gameBlue, radius: 20, opacity: 0.4 }),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headings: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    color: palette.gameSnow,
  },
  subtitle: {
    color: hexToRgba(palette.gameSnow, 0.75),
  },
  percent: {
    color: palette.gameSnow,
  },
  continue: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.gameGold,
    ...glowStyle({ color: palette.gameGold, radius: 12, opacity: 0.6 }),
  },
  continueArrow: {
    color: palette.gamePurple,
    fontSize: 22,
  },
  art: {
    height: 128,
    marginTop: spacing.sm,
    marginHorizontal: -spacing.lg,
    marginBottom: -spacing.xs,
  },
  artImage: {
    width: '100%',
    height: '100%',
  },
});
