import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { narrate } from '@/audio';
import { SproutGuide } from '@/character';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { Pop } from '@/motion';
import { isLastStep, ONBOARDING_STEPS, useOnboardingStore } from '@/onboarding';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export default function WelcomeScreen() {
  const router = useRouter();
  const complete = useOnboardingStore((state) => state.complete);
  const [index, setIndex] = useState(0);
  const step = ONBOARDING_STEPS[index];
  const last = isLastStep(index);

  useEffect(() => {
    narrate(step.message);
  }, [step]);

  const finish = () => {
    complete();
    router.replace('/world');
  };

  return (
    <Screen>
      <View style={styles.content} testID="welcome-screen">
        <Pop retriggerId={step.id}>
          <Text variant="title" style={styles.glyph}>
            {step.glyph}
          </Text>
          <Text variant="title" style={styles.title} testID="welcome-title">
            {step.title}
          </Text>
        </Pop>
        <SproutGuide message={step.message} mascot={null} testID="welcome-guide" />
        <View
          style={styles.dots}
          accessibilityLabel={`Step ${index + 1} of ${ONBOARDING_STEPS.length}`}
        >
          {ONBOARDING_STEPS.map((entry, i) => (
            <View key={entry.id} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <Button
          label={last ? "Let's go!" : 'Next'}
          onPress={last ? finish : () => setIndex(index + 1)}
        />
        {!last ? (
          <Pressable
            onPress={finish}
            accessibilityRole="button"
            accessibilityLabel="Skip the introduction"
            style={styles.skip}
            testID="welcome-skip"
          >
            <Text variant="caption" color="textMuted">
              Skip
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', gap: spacing.lg, padding: spacing.lg },
  glyph: { textAlign: 'center', fontSize: 64, lineHeight: 80 },
  title: { textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  dotActive: { backgroundColor: colors.accentLeaf, width: 24 },
  skip: {
    alignSelf: 'center',
    minHeight: 44,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
