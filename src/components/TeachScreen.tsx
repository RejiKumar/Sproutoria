import { BackControl } from '@/design-system/BackControl';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/design-system/Button';
import { EmptyState } from '@/components/state-views';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { useActiveChild } from '@/parents';
import { TEACH_PROMPT_SETS } from '@/teachSprout/sequences';
import { spacing } from '@/theme/spacing';

export interface TeachScreenProps {
  sequenceId: string;
  onFinish: (sequenceId: string) => void;
  onDone: () => void;
}

/**
 * Teach Sprout: the child teaches a concept back by working through a fixed, authored sequence of
 * prompts. Nothing is typed into the app and nothing is recorded until the last step — at which point
 * `onFinish` stores only the sequence id. There is no model call and no data leaves the device, which
 * is exactly why the child's words cannot be transmitted: the app never captures them.
 */
export function TeachScreen({ sequenceId, onFinish, onDone }: TeachScreenProps) {
  const { activeChildId } = useActiveChild();
  const sequence = useMemo(
    () => TEACH_PROMPT_SETS.find((candidate) => candidate.id === sequenceId),
    [sequenceId],
  );
  const [step, setStep] = useState(0);

  if (!activeChildId) {
    return (
      <Screen>
        <EmptyState
          title="No sprout yet"
          message="Choose or add a child profile to teach back what you have learned."
          actionLabel="Go back"
          onAction={onDone}
        />
      </Screen>
    );
  }

  if (!sequence) {
    return (
      <Screen>
        <EmptyState
          title="Teach not found"
          message="This teaching sequence is no longer available."
          actionLabel="Go back"
          onAction={onDone}
        />
      </Screen>
    );
  }

  const current = sequence.steps[step];
  const last = step === sequence.steps.length - 1;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BackControl onPress={onDone} />
        <Text variant="heading" testID="teach-title">
          {sequence.title}
        </Text>
        <Text variant="caption" color="textMuted">
          {sequence.framing}
        </Text>

        <View style={styles.stepCard} testID="teach-step">
          <Text variant="label" color="textMuted">
            Step {step + 1} of {sequence.steps.length}
          </Text>
          <Text variant="heading">{current.heading}</Text>
          <Text variant="body">{current.instruction}</Text>
        </View>

        {last ? (
          <Button
            label="I taught it!"
            accessibilityLabel="Finish Teach Sprout"
            onPress={() => {
              onFinish(sequence.id);
              onDone();
            }}
          />
        ) : (
          <Button
            label="Did it"
            accessibilityLabel="Next Teach Sprout step"
            onPress={() => setStep(step + 1)}
          />
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  stepCard: {
    gap: spacing.sm,
  },
});
