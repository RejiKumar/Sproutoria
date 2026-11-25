import { StyleSheet, View } from 'react-native';

import { Text } from '@/design-system/Text';
import { Pop } from '@/motion';
import {
  DAILY_GOAL,
  streakAtRisk,
  todayProgress,
  visibleStreak,
  type StreakState,
} from '@/streak/rules';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export function streakMessage(state: StreakState, now: Date, goal: number = DAILY_GOAL): string {
  const streak = visibleStreak(state, now);
  const done = todayProgress(state, now, goal);
  const remaining = goal - done;
  if (remaining <= 0) {
    return 'Daily goal complete! Your garden is growing 🌻';
  }
  if (streakAtRisk(state, now)) {
    return `Play today to keep your ${streak}-day streak!`;
  }
  if (streak > 0) {
    return `${remaining} more ${remaining === 1 ? 'game' : 'games'} to reach today's goal`;
  }
  return `Play ${goal} ${goal === 1 ? 'game' : 'games'} today to start a streak`;
}

export function StreakCard({
  state,
  now = new Date(),
  goal = DAILY_GOAL,
}: {
  state: StreakState;
  now?: Date;
  goal?: number;
}) {
  const streak = visibleStreak(state, now);
  const done = todayProgress(state, now, goal);
  const message = streakMessage(state, now, goal);
  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={`${streak} day streak. ${done} of ${goal} games today. ${message}`}
      testID="streak-card"
    >
      <Pop retriggerId={streak}>
        <Text variant="heading" testID="streak-count">
          {`🔥 ${streak}`}
        </Text>
      </Pop>
      <View style={styles.body}>
        <View style={styles.dots}>
          {Array.from({ length: goal }, (_, i) => (
            <View
              key={i}
              testID={i < done ? 'goal-dot-full' : 'goal-dot-empty'}
              style={[styles.dot, i < done && styles.dotFull]}
            />
          ))}
        </View>
        <Text variant="caption" color="textMuted" testID="streak-message">
          {message}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  body: { flex: 1, gap: spacing.xs },
  dots: { flexDirection: 'row', gap: spacing.xs },
  dot: {
    width: 18,
    height: 18,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.accentLeaf,
  },
  dotFull: { backgroundColor: colors.accentLeaf },
});
