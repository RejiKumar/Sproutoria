import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { announce, feedbackAnnouncement, rewardAnnouncement } from '@/a11y';
import { ConfettiBurst } from '@/celebration/ConfettiBurst';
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
import { resolveQuestionVisual } from '@/content/questionVisualAssets';
import type { QuestionVisualDefinition } from '@/data/model/content';
import type { AnswerFeedback } from '@/state/playSessionStore';
import { GlowCard } from '@/game-ui/GlowCard';
import { LevelStrip } from '@/game-ui/LevelStrip';
import { ProgressBar } from '@/game-ui/ProgressBar';
import { StarRow } from '@/game-ui/StarRow';
import { Pulse, Reveal, Shake } from '@/motion';
import { buildCelebrationPlan } from '@/motion/celebrate';
import { useReduceMotion } from '@/motion/reduce-motion';
import { colors } from '@/theme/colors';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export const RESULT_HOLD_MS = 1500;

const PRAISE_PHRASES = [
  'Awesome! You got it!',
  'Great job — correct!',
  'You nailed it!',
  'Fantastic! That\u2019s right!',
  'Super! Well done!',
] as const;

/**
 * Rotating praise chosen by the answered question id so each correct answer
 * surprises the child with a fresh celebration message (Candy-Crush style).
 */
export function praisePhraseFor(questionId: string): string {
  const sum = Array.from(questionId).reduce((total, char) => total + char.charCodeAt(0), 0);
  return PRAISE_PHRASES[sum % PRAISE_PHRASES.length];
}

export interface GameScreenProps {
  session: PlaySession | null;
  pending: boolean;
  error: unknown;
  feedback?: AnswerFeedback | null;
  onRetry: () => void;
  onSubmitAnswer: (answer: unknown) => void;
  onDone: () => void;
  onBack?: () => void;
  /** Order of the level in play, used to render the numbered level strip. */
  levelNumber?: number;
  /** Total levels available for this game (Candy-Crush-style 1..N strip). */
  totalLevels?: number;
}

const QUESTION_TONES = {
  pickOne: colors.accentSun,
  pickMany: colors.accentSky,
  open: colors.accentLeaf,
} as const;

export function GameScreen({
  session,
  pending,
  error,
  feedback,
  onRetry,
  onSubmitAnswer,
  onDone,
  onBack,
  levelNumber,
  totalLevels,
}: GameScreenProps) {
  const [visit, setVisit] = useState(0);
  const [celebratedSessionId, setCelebratedSessionId] = useState<string | null>(null);
  const [releasedFeedbackId, setReleasedFeedbackId] = useState<string | null>(null);
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduceMotion = useReduceMotion();

  const question = session ? getActiveQuestion(session) : null;
  const feedbackQuestionId = feedback?.questionId ?? null;
  const isGradedResult = Boolean(
    session && question && feedbackQuestionId && feedbackQuestionId !== question.id,
  );
  const isHeldResult = Boolean(
    isGradedResult && feedbackQuestionId && releasedFeedbackId !== feedbackQuestionId,
  );

  useEffect(() => {
    return () => {
      if (autoAdvanceTimer.current) {
        clearTimeout(autoAdvanceTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (session && session.state === 'complete' && session.rewarded.length > 0) {
      const message = rewardAnnouncement(session.rewarded.map((reward) => reward.name));
      if (message) {
        announce(message, 'success');
      }
      void getHapticsService().notification('success');
    }
  }, [session]);

  useEffect(() => {
    if (!isHeldResult || !feedback) {
      return;
    }
    autoAdvanceTimer.current = setTimeout(() => {
      setReleasedFeedbackId(feedback.questionId);
    }, RESULT_HOLD_MS);
    return () => {
      if (autoAdvanceTimer.current) {
        clearTimeout(autoAdvanceTimer.current);
      }
    };
  }, [isHeldResult, feedback, releasedFeedbackId]);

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
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <BackRow onBack={onBack} />
          {session ? (
            <Card id={session.gameId}>
              <View style={styles.completionHeader}>
                <Text variant="heading">You finished {session.gameName}!</Text>
              </View>
              <View style={styles.completionStars}>
                <StarRow count={starCountFor(session.accuracy)} total={3} size={22} />
              </View>
              <View style={styles.completionMetrics}>
                <View
                  style={[
                    styles.metric,
                    glowStyle({ color: colors.accentSun, radius: 12, opacity: 0.3 }),
                  ]}
                >
                  <Text variant="heading" color="accentSun">
                    {session.score}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    Score
                  </Text>
                </View>
                <View
                  style={[
                    styles.metric,
                    glowStyle({ color: colors.accentLeaf, radius: 12, opacity: 0.3 }),
                  ]}
                >
                  <Text variant="heading" color="accentLeaf">
                    {Math.round(session.accuracy * 100)}%
                  </Text>
                  <Text variant="caption" color="textMuted">
                    Accuracy
                  </Text>
                </View>
              </View>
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
        </ScrollView>
        {showCelebration && plan ? (
          <CelebrationOverlay plan={plan} onDismiss={() => setCelebratedSessionId(session.id)} />
        ) : null}
      </Screen>
    );
  }

  if (!question) {
    return (
      <Screen>
        <EmptyState title="No question available" message="There is nothing to play yet." />
      </Screen>
    );
  }

  const displayIndex = visit * 1000 + session.currentIndex;
  const activeFeedback = feedback?.questionId === question.id ? feedback : null;

  if (isHeldResult && feedback) {
    const heldIndex = session.questions.findIndex((entry) => entry.id === feedback.questionId);
    const heldQuestion = heldIndex >= 0 ? session.questions[heldIndex] : null;
    if (heldQuestion) {
      const showBurst = feedback.correct && !reduceMotion;
      return (
        <Screen>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <BackRow onBack={onBack} />
            <Reveal>
              <QuestionScene
                visual={heldQuestion.visual}
                prompt={heldQuestion.prompt}
                kind={heldQuestion.kind}
                gameName={session.gameName}
                questionIndex={heldIndex}
                questionCount={session.questions.length}
                correct={feedback.correct}
                hint={heldQuestion.hint}
              />
              <FeedbackBanner correct={feedback.correct} questionId={feedback.questionId} />
            </Reveal>
          </ScrollView>
          {showBurst ? (
            <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="correct-burst">
              <ConfettiBurst key={`${session.id}:${feedback.questionId}`} />
            </View>
          ) : null}
        </Screen>
      );
    }
  }

  return (
    <Screen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <BackRow onBack={onBack} />
        <ProgressBar
          progress={session.currentIndex / session.questions.length}
          color={colors.accentSun}
          height={12}
          testID="question-progress"
        />
        {levelNumber !== undefined && totalLevels !== undefined && totalLevels > 1 ? (
          <View style={styles.levelRow} testID="level-strip-row">
            <Text variant="caption" color="textMuted">
              Level {levelNumber}
            </Text>
            <LevelStrip total={totalLevels} unlocked={levelNumber} current={levelNumber} />
          </View>
        ) : null}
        <Reveal retriggerId={question.id}>
          <QuestionScene
            visual={question.visual}
            prompt={question.prompt}
            kind={question.kind}
            gameName={session.gameName}
            questionIndex={session.currentIndex}
            questionCount={session.questions.length}
            correct={activeFeedback?.correct ?? null}
            hint={question.hint}
          />
        </Reveal>
        <QuestionOptions
          key={question.id}
          kind={question.kind}
          displayedOptions={displayOptions(question, displayIndex)}
          feedback={activeFeedback}
          onSubmit={onSubmitAnswer}
        />
      </ScrollView>
    </Screen>
  );
}

function starCountFor(accuracy: number): number {
  if (accuracy >= 0.9) {
    return 3;
  }
  if (accuracy >= 0.6) {
    return 2;
  }
  return 1;
}

function BackRow({ onBack }: { onBack?: () => void }) {
  if (!onBack) {
    return null;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={onBack}
      style={styles.back}
      hitSlop={10}
    >
      <Text variant="label" color="textMuted">
        ‹ Back
      </Text>
    </Pressable>
  );
}

function QuestionScene({
  visual,
  prompt,
  kind,
  gameName,
  questionIndex,
  questionCount,
  correct,
  hint,
}: {
  visual?: QuestionVisualDefinition;
  prompt: string;
  kind: string;
  gameName: string;
  questionIndex: number;
  questionCount: number;
  correct: boolean | null;
  hint?: string;
}) {
  const tone =
    correct === null
      ? QUESTION_TONES[kind === 'open' ? 'open' : kind === 'pick-many' ? 'pickMany' : 'pickOne']
      : correct
        ? colors.accentLeaf
        : colors.danger;
  return (
    <GlowCard tone={tone}>
      <View style={styles.sceneVisual}>
        <QuestionVisual visual={visual} />
      </View>
      <Text variant="heading" style={styles.scenePrompt}>
        {prompt}
      </Text>
      {hint ? <HintChip key={questionIndex} hint={hint} /> : null}
      <Text variant="caption" color="textMuted">
        {gameName} · Question {questionIndex + 1} of {questionCount}
      </Text>
    </GlowCard>
  );
}

function HintChip({ hint }: { hint: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.hintArea}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? 'Hide hint' : 'Show hint'}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        hitSlop={6}
        style={[styles.hintChip, open && styles.hintChipOpen]}
      >
        <Text variant="label" color={open ? 'accentSun' : 'textMuted'}>
          💡 Hint
        </Text>
      </Pressable>
      {open ? (
        <Reveal>
          <View style={styles.hintBody} testID="question-hint">
            <Text variant="body">{hint}</Text>
          </View>
        </Reveal>
      ) : null}
    </View>
  );
}

function QuestionVisual({ visual }: { visual?: QuestionVisualDefinition }) {
  if (!visual) {
    return null;
  }

  const source = resolveQuestionVisual(visual.assetId);

  if (source) {
    return (
      <Image
        source={source}
        style={styles.visual}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        accessibilityRole="image"
        accessibilityLabel="Question image"
        testID="question-visual-image"
      />
    );
  }

  if (visual.emoji) {
    return (
      <View style={styles.emojiDisc}>
        <Text style={styles.visualEmoji} accessibilityRole="image" testID="question-visual-emoji">
          {visual.emoji}
        </Text>
      </View>
    );
  }

  return null;
}

function FeedbackBanner({ correct, questionId }: { correct: boolean; questionId: string }) {
  const label = correct ? praisePhraseFor(questionId) : 'Not quite — keep going!';
  const color = correct ? colors.accentLeaf : colors.danger;

  useEffect(() => {
    announce(feedbackAnnouncement(correct), correct ? 'success' : 'error');
    void getHapticsService().notification(correct ? 'success' : 'error');
  }, [correct, questionId]);

  if (correct) {
    return (
      <Pulse active retriggerId={questionId} style={styles.feedbackWrap}>
        <View
          style={[
            styles.feedback,
            { borderColor: color },
            glowStyle({ color, radius: 14, opacity: 0.55 }),
          ]}
        >
          <Text variant="heading" color={correct ? 'accentLeaf' : 'danger'} testID="feedback-label">
            {label}
          </Text>
        </View>
      </Pulse>
    );
  }

  return (
    <Shake active retriggerId={questionId} style={styles.feedbackWrap}>
      <View
        style={[
          styles.feedback,
          { borderColor: color },
          glowStyle({ color, radius: 14, opacity: 0.55 }),
        ]}
      >
        <Text variant="heading" color={correct ? 'accentLeaf' : 'danger'} testID="feedback-label">
          {label}
        </Text>
      </View>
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
  const [picked, setPicked] = useState<number[]>([]);
  const [textAnswer, setTextAnswer] = useState('');

  if (kind === 'open') {
    return (
      <View style={styles.stack}>
        <TextInput
          value={textAnswer}
          onChangeText={setTextAnswer}
          placeholder="Type your answer"
          placeholderTextColor={colors.textMuted}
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
        {displayedOptions.map((option, index) => (
          <Pressable
            key={`${option}:${index}`}
            accessibilityRole="button"
            onPress={() => onSubmit(option)}
            style={styles.option}
          >
            <Text variant="heading" style={styles.optionText}>
              {option}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }

  if (kind === 'sequence') {
    return (
      <SequenceOptions
        displayedOptions={displayedOptions}
        feedback={feedback}
        onSubmit={onSubmit}
      />
    );
  }

  const toggle = (index: number) => {
    setPicked((current) =>
      current.includes(index) ? current.filter((entry) => entry !== index) : [...current, index],
    );
  };

  const pickedValues = Array.from(
    new Set(displayedOptions.filter((_, index) => picked.includes(index))),
  );

  return (
    <View style={styles.stack}>
      {feedback ? (
        <FeedbackBanner correct={feedback.correct} questionId={feedback.questionId} />
      ) : null}
      {displayedOptions.map((option, index) => {
        const selected = picked.includes(index);
        return (
          <Pressable
            key={`${option}:${index}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => toggle(index)}
            style={[styles.option, selected && styles.optionSelected]}
          >
            <Text variant="heading" style={styles.optionText}>
              {option}
            </Text>
          </Pressable>
        );
      })}
      <Button
        label="Submit"
        disabled={picked.length === 0}
        onPress={() => onSubmit(pickedValues)}
      />
    </View>
  );
}

function SequenceOptions({
  displayedOptions,
  feedback,
  onSubmit,
}: {
  displayedOptions: string[];
  feedback?: AnswerFeedback | null;
  onSubmit: (answer: unknown) => void;
}) {
  const [built, setBuilt] = useState<number[]>([]);
  const toggle = (index: number) => {
    setBuilt((current) =>
      current.includes(index) ? current.filter((entry) => entry !== index) : [...current, index],
    );
  };
  const clear = () => setBuilt([]);
  const builtValues = built.map((index) => displayedOptions[index]);
  const submit = () => {
    if (built.length === 0) {
      return;
    }
    onSubmit(builtValues);
  };

  return (
    <View style={styles.stack}>
      {feedback ? (
        <FeedbackBanner correct={feedback.correct} questionId={feedback.questionId} />
      ) : null}
      <Text variant="caption" color="textMuted" style={styles.sequenceInstruction}>
        Tap the pieces in order to build the pattern.
      </Text>
      <View style={styles.sequencePreview}>
        <Text variant="caption" color="textMuted">
          Your pattern:
        </Text>
        <View style={styles.sequencePieces}>
          {built.length === 0 ? (
            <Text variant="caption" color="textMuted">
              (tap the pieces below)
            </Text>
          ) : (
            builtValues.map((value, index) => (
              <View
                key={`${built[index]}:${index}`}
                style={styles.sequencePiece}
                testID="sequence-piece"
              >
                <Text variant="label">{value}</Text>
              </View>
            ))
          )}
        </View>
        {built.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear pattern"
            onPress={clear}
            hitSlop={6}
          >
            <Text variant="label" color="textMuted">
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>
      {displayedOptions.map((option, index) => {
        const position = built.indexOf(index);
        const selected = position >= 0;
        return (
          <Pressable
            key={`${option}:${index}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => toggle(index)}
            style={[styles.option, selected && styles.optionSelected]}
          >
            <View style={styles.optionRow}>
              <Text variant="heading" style={styles.optionText}>
                {option}
              </Text>
              {selected ? (
                <View style={styles.positionBadge}>
                  <Text variant="caption" color="accentSun" testID="sequence-position">
                    {position + 1}
                  </Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        );
      })}
      <Button label="Submit" disabled={built.length === 0} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  stack: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  back: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  sceneVisual: {
    backgroundColor: hexToRgba(palette.nightMid, 0.6),
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  scenePrompt: {
    textAlign: 'center',
  },
  visual: {
    width: '100%',
    height: 176,
  },
  emojiDisc: {
    width: 132,
    height: 132,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visualEmoji: {
    fontSize: 64,
    textAlign: 'center',
  },
  option: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  optionText: {
    color: colors.text,
  },
  optionSelected: {
    borderColor: colors.accentSun,
    backgroundColor: hexToRgba(colors.accentSun, 0.18),
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    color: colors.text,
    fontSize: 18,
  },
  feedbackWrap: {
    alignSelf: 'center',
    marginVertical: spacing.sm,
  },
  feedback: {
    borderWidth: 2,
    borderRadius: radii.xl,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  spacer: {
    marginTop: spacing.lg,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  sequenceInstruction: {
    textAlign: 'center',
  },
  sequencePreview: {
    gap: spacing.xs,
    alignItems: 'center',
  },
  sequencePieces: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xxs,
  },
  sequencePiece: {
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.accentBerry,
    backgroundColor: colors.surface,
    paddingVertical: spacing.xxs,
    paddingHorizontal: spacing.md,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  positionBadge: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintArea: {
    gap: spacing.xs,
    alignItems: 'flex-start',
    marginVertical: spacing.xs,
  },
  hintChip: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingVertical: spacing.xxs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  hintChipOpen: {
    borderColor: colors.accentSun,
  },
  hintBody: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.sm,
    alignSelf: 'stretch',
  },
  completionHeader: {
    alignItems: 'center',
  },
  completionStars: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  completionMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  metric: {
    width: 96,
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    gap: spacing.xxs,
  },
});
