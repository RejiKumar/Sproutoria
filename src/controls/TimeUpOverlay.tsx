import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { BONUS_MINUTES, isTimeUp, usageForDay } from '@/controls/rules';
import { selectControls, useControlsStore } from '@/controls/store';
import { Button } from '@/design-system/Button';
import { Text } from '@/design-system/Text';
import { selectActiveChildId, useParentStore } from '@/parents';
import { dayKey } from '@/streak/rules';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

function makeChallenge(): { a: number; b: number } {
  return { a: 6 + Math.floor(Math.random() * 6), b: 6 + Math.floor(Math.random() * 6) };
}

/**
 * A full-screen "time for a rest" cover once the daily limit is reached. A grown-up can add a
 * little more time by answering a multiplication question, a gate a young child cannot pass by
 * tapping.
 */
export function TimeUpOverlay() {
  const childId = useParentStore(selectActiveChildId);
  const timeUp = useControlsStore((state) => {
    if (!childId) {
      return false;
    }
    return isTimeUp(
      selectControls(state, childId),
      usageForDay(state.usageByChild[childId], dayKey(new Date())),
    );
  });
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState('');
  const [wrong, setWrong] = useState(false);
  const [challenge, setChallenge] = useState(makeChallenge);

  if (!timeUp || !childId) {
    return null;
  }

  const submit = () => {
    if (Number(answer) === challenge.a * challenge.b) {
      useControlsStore.getState().grantBonus(childId, BONUS_MINUTES);
      setAsking(false);
      setAnswer('');
      setWrong(false);
    } else {
      setWrong(true);
      setAnswer('');
    }
  };

  return (
    <View style={styles.cover} testID="time-up-overlay" accessibilityViewIsModal>
      <Text variant="title" style={styles.centered}>
        🌙
      </Text>
      <Text variant="title" style={styles.centered}>
        Time for a rest!
      </Text>
      <Text variant="body" color="textMuted" style={styles.centered}>
        Sprout is sleepy. Come back tomorrow for more adventures!
      </Text>
      {asking ? (
        <View style={styles.gate}>
          <Text variant="label" style={styles.centered} testID="time-up-question">
            {`For grown-ups: what is ${challenge.a} × ${challenge.b}?`}
          </Text>
          <TextInput
            value={answer}
            onChangeText={(text) => {
              setAnswer(text.replace(/[^0-9]/g, ''));
              setWrong(false);
            }}
            keyboardType="number-pad"
            accessibilityLabel="Answer the grown-up question"
            style={styles.input}
            testID="time-up-answer"
          />
          {wrong ? (
            <Text variant="caption" color="danger" style={styles.centered}>
              Not quite. Try again.
            </Text>
          ) : null}
          <Button label={`Add ${BONUS_MINUTES} minutes`} onPress={submit} />
        </View>
      ) : (
        <Button
          label="Ask a grown-up"
          variant="secondary"
          onPress={() => {
            setChallenge(makeChallenge());
            setAsking(true);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    zIndex: 1000,
    elevation: 1000,
  },
  centered: { textAlign: 'center' },
  gate: { alignSelf: 'stretch', gap: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: 20,
    textAlign: 'center',
  },
});
