import { Pressable, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { GOAL_OPTIONS, LIMIT_OPTIONS } from '@/controls/rules';
import { selectControls, useControlsStore } from '@/controls/store';
import { Text } from '@/design-system/Text';
import { useActiveChild } from '@/parents';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

function Chips<T extends number | null>({
  options,
  value,
  label,
  render,
  onChange,
}: {
  options: readonly T[];
  value: T;
  label: (option: T) => string;
  render: (option: T) => string;
  onChange: (option: T) => void;
}) {
  return (
    <View style={styles.row}>
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable
            key={String(option)}
            accessibilityRole="button"
            accessibilityLabel={label(option)}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{render(option)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Parent-set daily goal and screen-time limit for the active child. */
export function ParentControls() {
  const { activeChildId, profile } = useActiveChild();
  const controls = useControlsStore(useShallow((state) => selectControls(state, activeChildId)));
  const setDailyGoal = useControlsStore((state) => state.setDailyGoal);
  const setDailyLimit = useControlsStore((state) => state.setDailyLimit);

  return (
    <View style={styles.section} testID="parent-controls">
      <Text variant="heading">Daily goal and screen time</Text>
      {!activeChildId ? (
        <Text variant="caption" color="textMuted">
          Choose a child profile to set a daily goal and time limit.
        </Text>
      ) : (
        <>
          <Text variant="caption" color="textMuted">
            {`Settings for ${profile?.nickname ?? 'this child'}.`}
          </Text>
          <Text variant="label" color="textMuted">
            Games to play each day
          </Text>
          <Chips
            options={GOAL_OPTIONS}
            value={controls.dailyGoal as (typeof GOAL_OPTIONS)[number]}
            label={(n) => `Daily goal ${n} games`}
            render={(n) => String(n)}
            onChange={(n) => setDailyGoal(activeChildId, n)}
          />
          <Text variant="label" color="textMuted">
            Screen time limit
          </Text>
          <Chips
            options={LIMIT_OPTIONS}
            value={controls.dailyLimitMinutes}
            label={(m) => (m === null ? 'No time limit' : `Limit ${m} minutes a day`)}
            render={(m) => (m === null ? 'Off' : `${m} min`)}
            onChange={(m) => setDailyLimit(activeChildId, m)}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextActive: { color: colors.textOnBrand },
});
