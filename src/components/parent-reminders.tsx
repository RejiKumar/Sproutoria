import { Pressable, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { getNotificationService, useNotificationStore } from '@/notifications';
import { Button } from '@/design-system/Button';
import { Text } from '@/design-system/Text';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOUR_OPTIONS = ['09:00', '12:00', '15:00', '18:00', '20:00'];

export function ParentReminders() {
  const available = getNotificationService().available;
  const { preferences, setEnabled, setWeeklySummaryDay, setWeeklySummaryTime } =
    useNotificationStore(
      useShallow((state) => ({
        preferences: state.preferences,
        setEnabled: state.setEnabled,
        setWeeklySummaryDay: state.setWeeklySummaryDay,
        setWeeklySummaryTime: state.setWeeklySummaryTime,
      })),
    );

  return (
    <View testID="parent-reminders" style={styles.section}>
      <Text variant="heading">Parent reminders</Text>
      <Text variant="caption" color="textMuted">
        Optional weekly summary of learning. Off by default.
      </Text>

      {!available ? (
        <Text
          variant="caption"
          color="textMuted"
        >{`Notifications aren't available in this build yet.`}</Text>
      ) : null}

      {available ? (
        <View style={styles.controls}>
          <Button
            label={preferences.enabled ? 'Turn off reminders' : 'Turn on reminders'}
            variant="secondary"
            onPress={() => setEnabled(!preferences.enabled)}
          />

          {preferences.enabled ? (
            <View style={styles.group}>
              <Text variant="label" color="textMuted">
                Day
              </Text>
              <View style={styles.pillRow}>
                {WEEKDAY_LABELS.map((label, day) => (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityLabel={`Weekday ${label}`}
                    onPress={() => setWeeklySummaryDay(day)}
                    style={[styles.pill, preferences.weeklySummaryDay === day && styles.pillActive]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        preferences.weeklySummaryDay === day && styles.pillTextActive,
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text variant="label" color="textMuted">
                Time
              </Text>
              <View style={styles.pillRow}>
                {HOUR_OPTIONS.map((hour) => (
                  <Pressable
                    key={hour}
                    accessibilityRole="button"
                    accessibilityLabel={`Hour ${hour}`}
                    onPress={() => setWeeklySummaryTime(hour)}
                    style={[
                      styles.pill,
                      preferences.weeklySummaryTime === hour && styles.pillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        preferences.weeklySummaryTime === hour && styles.pillTextActive,
                      ]}
                    >
                      {hour}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, width: '100%' },
  controls: { gap: spacing.sm },
  group: { gap: spacing.xs },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  pillActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  pillText: { fontSize: 13, fontWeight: '600', color: colors.text },
  pillTextActive: { color: colors.textOnBrand },
});
