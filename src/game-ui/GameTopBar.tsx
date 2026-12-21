import { StyleSheet, Text as RNText, View } from 'react-native';

import { useAuth } from '@/auth';
import { PressedScale } from '@/design-system/PressedScale';
import { ProgressBar } from '@/game-ui/ProgressBar';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

const CONTROL = 44;

export interface RoundControlProps {
  glyph: string;
  label: string;
  onPress?: () => void;
  testID?: string;
  tone?: string;
}

/** Circular game control used for back / hint in the reference top bar. */
export function RoundControl({
  glyph,
  label,
  onPress,
  testID,
  tone = palette.gameSnow,
}: RoundControlProps) {
  return (
    <PressedScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      testID={testID}
      hitSlop={4}
      style={styles.controlPress}
    >
      <View
        style={[
          styles.control,
          { borderColor: hexToRgba(tone, 0.45) },
          glowStyle({ color: tone, radius: 12, opacity: 0.22 }),
        ]}
      >
        <RNText style={[styles.glyph, { color: tone }]}>{glyph}</RNText>
      </View>
    </PressedScale>
  );
}

export interface GameTopBarProps {
  progress: number;
  progressTestID?: string;
  onBack?: () => void;
  /** Right-hand control; the hint toggle while a question is on screen. */
  onHint?: () => void;
  hintLabel?: string;
  hintVisible?: boolean;
}

/**
 * Gameplay header from the reference: round back control, wide rounded progress
 * bar, and a round secondary control.
 */
export function GameTopBar({
  progress,
  progressTestID = 'question-progress',
  onBack,
  onHint,
  hintLabel = 'Show hint',
  hintVisible = false,
}: GameTopBarProps) {
  const { isSignedIn } = useAuth();
  return (
    <View
      style={[styles.bar, isSignedIn ? { paddingRight: CONTROL + spacing.md } : null]}
      testID="game-top-bar"
    >
      {onBack ? <RoundControl glyph="‹" label="Back" onPress={onBack} testID="game-back" /> : null}
      <ProgressBar
        progress={progress}
        color={palette.gameGold}
        trackColor={hexToRgba(palette.gameSnow, 0.18)}
        height={14}
        testID={progressTestID}
        style={styles.progress}
      />
      <RoundControl
        glyph="💡"
        label={hintLabel}
        onPress={onHint}
        tone={hintVisible ? palette.gameGold : palette.gameSnow}
        testID="game-hint"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  controlPress: {
    borderRadius: radii.pill,
  },
  control: {
    width: CONTROL,
    height: CONTROL,
    borderRadius: CONTROL / 2,
    borderWidth: 1.5,
    backgroundColor: hexToRgba(palette.gameAbyss, 0.72),
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 22,
  },
  progress: {
    flex: 1,
    borderRadius: radii.pill,
  },
});
