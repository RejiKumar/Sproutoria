import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { announce, feedbackAnnouncement, rewardAnnouncement } from '@/a11y';
import { getHapticsService } from '@/haptics';
import { CelebrationOverlay } from '@/celebration/CelebrationOverlay';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { EmptyState, ErrorState, LoadingState } from '@/components/state-views';
import { displayOptions } from '@/game/display';
import { getActiveQuestion } from '@/game/session';
import type { PlaySession } from '@/game/types';
import type { AnswerFeedback } from '@/state/playSessionStore';
import { Pulse, Reveal, Shake } from '@/motion';
import { buildCelebrationPlan } from '@/motion/celebrate';
import { useReduceMotion } from '@/motion/reduce-motion';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export interface GameScreenProps {
  session: PlaySession | null;
  pending: boolean;
  error: unknown;
  feedback?: AnswerFeedback | null;
  onRetry: () => void;
  onSubmitAnswer: (answer: unknown) => void;
  onDone: () => void;
}

export function GameScreen({
  session,
  pending,
  error,
  feedback,
  onRetry,
  onSubmitAnswer,
  onDone,
}: GameScreenProps) {
  const [visit, setVisit] = useState(0);
  const [celebratedSessionId, setCelebratedSessionId] = useState<string | null>(null);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (session && session.state === 'complete' && session.rewarded.length > 0) {
      const message = rewardAnnouncement(session.rewarded.map((reward) => reward.name));
      if (message) {
        announce(message, 'success');
      }
      void getHapticsService().notification('success');
    }
  }, [session]);

  if (pending) {
    return (
      <Screen>
        <LoadingState label="Preparing game…" />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <ErrorState error={error} onRetry={onRetry} />
      </Screen>
    );
  }

  if (!session || session.state === 'complete') {
    const plan = session
      ? buildCelebrationPlan({
          gameName: session.gameName,
          score: session.score,
          accuracy: session.accuracy,
          rewarded: session.rewarded,
          reduceMotion,
        })
      : null;
    const showCelebration =
      session !== null && plan !== null && plan.burst && celebratedSessionId !== session.id;

    return (
      <Screen>
        {session ? (
          <Card id={session.gameId}>
            <Text variant="heading">You finished {session.gameName}!</Text>
            <Text variant="body">Score: {session.score}</Text>
            <Text variant="body">Accuracy: {Math.round(session.accuracy * 100)}%</Text>
            {session.rewarded.length > 0 ? (
              <Text variant="caption" color="textMuted">
                Rewards: {session.rewarded.map((reward) => reward.name).join(', ')}
              </Text>
            ) : null}
            <View style={styles.spacer}>
              <Button
                label="Play again"
                onPress={() => {
                  setVisit((current) => current + 1);
                  onDone();
                }}
              />
            </View>
          </Card>
        ) : (
          <EmptyState
            title="Game not available"
            message="This game could not be found in the content pack."
          />
        )}
        {showCelebration && plan ? (
          <CelebrationOverlay plan={plan} onDismiss={() => setCelebratedSessionId(session.id)} />
        ) : null}
      </Screen>
    );
  }

  const question = getActiveQuestion(session);
  if (!question) {
    return (
      <Screen>
        <EmptyState title="No question available" message="There is nothing to play yet." />
      </Screen>
    );
  }

  const displayIndex = visit * 1000 + session.currentIndex;

  return (
    <Screen>
      <Reveal retriggerId={question.id}>
        <Text variant="heading">{question.prompt}</Text>
        <Text variant="caption" color="textMuted">
          {session.gameName} · Question {session.currentIndex + 1} of {session.questions.length}
        </Text>
      </Reveal>
      <QuestionOptions
        key={question.id}
        kind={question.kind}
        displayedOptions={displayOptions(question, displayIndex)}
        feedback={feedback}
        onSubmit={onSubmitAnswer}
      />
    </Screen>
  );
}

function FeedbackBanner({ correct, questionId }: { correct: boolean; questionId: string }) {
  const label = correct ? 'Nice one!' : 'Not quite — keep going!';
  const color = correct ? colors.accentLeaf : colors.danger;

  useEffect(() => {
    announce(feedbackAnnouncement(correct), correct ? 'success' : 'error');
    void getHapticsService().notification(correct ? 'success' : 'error');
  }, [correct, questionId]);

  if (correct) {
    return (
      <Pulse active retriggerId={questionId} style={[styles.feedback, { borderColor: color }]}>
        <Text variant="label" color={correct ? 'accentLeaf' : 'danger'} testID="feedback-label">
          {label}
        </Text>
      </Pulse>
    );
  }

  return (
    <Shake active retriggerId={questionId} style={[styles.feedback, { borderColor: color }]}>
      <Text variant="label" color={correct ? 'accentLeaf' : 'danger'} testID="feedback-label">
        {label}
      </Text>
    </Shake>
  );
}

function QuestionOptions({
  kind,
  displayedOptions,
  feedback,
  onSubmit,
}: {
  kind: string;
  displayedOptions: string[];
  feedback?: AnswerFeedback | null;
  onSubmit: (answer: unknown) => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [textAnswer, setTextAnswer] = useState('');

  if (kind === 'open') {
    return (
      <View style={styles.stack}>
        <TextInput
          value={textAnswer}
          onChangeText={setTextAnswer}
          placeholder="Type your answer"
          accessibilityLabel="Type your answer"
          style={styles.input}
          testID="game-open-input"
        />
        <Button
          label="Submit"
          disabled={textAnswer.trim().length === 0}
          onPress={() => onSubmit(textAnswer.trim())}
        />
      </View>
    );
  }

  if (kind === 'pick-one') {
    return (
      <View style={styles.stack}>
        {feedback ? (
          <FeedbackBanner correct={feedback.correct} questionId={feedback.questionId} />
        ) : null}
        {displayedOptions.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => onSubmit(option)}
            style={styles.option}
          >
            <Text variant="label">{option}</Text>
          </Pressable>
        ))}
      </View>
    );
  }

  const toggle = (option: string) => {
    setPicked((current) =>
      current.includes(option) ? current.filter((entry) => entry !== option) : [...current, option],
    );
  };

  return (
    <View style={styles.stack}>
      {feedback ? (
        <FeedbackBanner correct={feedback.correct} questionId={feedback.questionId} />
      ) : null}
      {displayedOptions.map((option) => {
        const selected = picked.includes(option);
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => toggle(option)}
            style={[styles.option, selected && styles.optionSelected]}
          >
            <Text variant="label">{option}</Text>
          </Pressable>
        );
      })}
      <Button label="Submit" disabled={picked.length === 0} onPress={() => onSubmit(picked)} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  option: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  optionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceMuted,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    color: colors.text,
  },
  feedback: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    alignSelf: 'flex-start',
  },
  spacer: {
    marginTop: spacing.md,
  },
});
