import { StyleSheet, View } from 'react-native';

import { ConfettiBurst } from '@/celebration/ConfettiBurst';
import { SkiaSparkle } from '@/celebration/SkiaSparkle';
import { Button } from '@/design-system/Button';
import { Text } from '@/design-system/Text';
import { StarRow } from '@/game-ui/StarRow';
import type { CelebrationPlan } from '@/motion/celebrate';
import { useReduceMotion } from '@/motion/reduce-motion';
import { colors } from '@/theme/colors';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface CelebrationOverlayProps {
  plan: CelebrationPlan;
  onDismiss: () => void;
}

/**
 * Full-screen celebration shown once per completed session that earned rewards.
 * Reduce Motion swaps the burst for a static summary (spec: never flash motion).
 */
export function CelebrationOverlay({ plan, onDismiss }: CelebrationOverlayProps) {
  const reduceMotion = useReduceMotion();
  const showBurst = plan.burst && !reduceMotion;

  return (
    <View accessibilityViewIsModal style={StyleSheet.absoluteFill} testID="celebration-overlay">
      <View
        style={[styles.backdrop, glowStyle({ color: colors.accentSun, radius: 60, opacity: 0.25 })]}
      />
      <SkiaSparkle size={260} />
      <View style={styles.content}>
        <View style={[styles.card, glowStyle({ color: palette.gold, radius: 28, opacity: 0.55 })]}>
          <View style={styles.sparkleRow}>
            <StarRow count={plan.starCount} total={3} size={26} />
          </View>
          <Text variant="title" style={styles.center}>
            Hooray, {plan.gameName}!
          </Text>
          <Text variant="label" style={styles.center} testID="celebration-stars">
            {plan.starCount > 0 ? `${'★'.repeat(plan.starCount)} of 3 stars` : 'No stars this time'}
          </Text>
          <View style={styles.stack}>
            <Text variant="body" color="accentSun" style={styles.center}>
              Score: {plan.score}
            </Text>
            <Text variant="caption" color="textMuted" style={styles.center}>
              Accuracy: {plan.accuracyPercent}%
            </Text>
          </View>
          {plan.rewardedNames.length > 0 ? (
            <Text
              variant="heading"
              color="accentSun"
              style={styles.center}
              testID="celebration-rewards"
            >
              You earned: {plan.rewardedNames.join(', ')}
            </Text>
          ) : null}
          <View style={styles.action}>
            <Button label="Nice!" onPress={onDismiss} />
          </View>
        </View>
      </View>
      {showBurst ? <ConfettiBurst /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: hexToRgba(palette.nightDeep, 0.98),
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: hexToRgba(palette.nightMid, 0.92),
    borderWidth: 2,
    borderColor: hexToRgba(palette.gold, 0.6),
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  sparkleRow: {
    flexDirection: 'row',
  },
  center: {
    textAlign: 'center',
  },
  stack: {
    alignItems: 'center',
    gap: spacing.xxs,
    marginVertical: spacing.xs,
  },
  action: {
    marginTop: spacing.md,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
});
