import { StyleSheet, View } from 'react-native';

import { ConfettiBurst } from '@/celebration/ConfettiBurst';
import { SkiaSparkle } from '@/celebration/SkiaSparkle';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { Text } from '@/design-system/Text';
import type { CelebrationPlan } from '@/motion/celebrate';
import { useReduceMotion } from '@/motion/reduce-motion';
import { colors } from '@/theme/colors';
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
      <View style={styles.backdrop} />
      <SkiaSparkle size={260} />
      <View style={styles.content}>
        <Card id="celebration" style={styles.card}>
          <Text variant="title" style={styles.center}>
            Hooray, {plan.gameName}!
          </Text>
          <Text variant="label" style={styles.center} testID="celebration-stars">
            {plan.starCount > 0 ? `${'★'.repeat(plan.starCount)} of 3 stars` : 'No stars this time'}
          </Text>
          <Text variant="body" style={styles.center}>
            Score: {plan.score}
          </Text>
          <Text variant="caption" color="textMuted" style={styles.center}>
            Accuracy: {plan.accuracyPercent}%
          </Text>
          {plan.rewardedNames.length > 0 ? (
            <Text
              variant="caption"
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
        </Card>
      </View>
      {showBurst ? <ConfettiBurst /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.backgroundAlt,
    opacity: 0.96,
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
    alignItems: 'center',
    gap: spacing.sm,
  },
  center: {
    textAlign: 'center',
  },
  action: {
    marginTop: spacing.sm,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
});
