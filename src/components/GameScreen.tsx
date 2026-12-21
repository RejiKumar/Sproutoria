import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { announce, feedbackAnnouncement, rewardAnnouncement } from '@/a11y';
import { ConfettiBurst } from '@/celebration/ConfettiBurst';
import { FlowerBurst } from '@/celebration/FlowerBurst';
import { isNarrating, narrate, playCue, stopNarration, whenNarrationIdle } from '@/audio';
import { optionGlyph, spokenOption, usePreReaderStore } from '@/prereader';
import { encouragementFor } from '@/character/guide';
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
import { AnswerButton } from '@/game-ui/AnswerButton';
import { GameTopBar } from '@/game-ui/GameTopBar';
import { AnimatedVisual } from '@/game-ui/AnimatedVisual';
import { GlowCard } from '@/game-ui/GlowCard';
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
  /**
   * Optional narrative strip rendered under the top bar but above the game content. Used by
   * adventures to keep the story context on screen while the child answers; never changes a gameplay
   * prop, so plain games are unaffected.
   */
  header?: React.ReactNode;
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
  header,
}: GameScreenProps) {
  const [visit, setVisit] = useState(0);
  const [celebratedSessionId, setCelebratedSessionId] = useState<string | null>(null);
  const [releasedFeedbackId, setReleasedFeedbackId] = useState<string | null>(null);
  const [hintState, setHintState] = useState<{ id: string | null; open: boolean }>({
    id: null,
    open: false,
  });
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduceMotion = useReduceMotion();

  const question = session ? getActiveQuestion(session) : null;
  const questionId = question?.id ?? null;
  const feedbackQuestionId = feedback?.questionId ?? null;
  const isGradedResult = Boolean(
    session && question && feedbackQuestionId && feedbackQuestionId !== question.id,
  );
  const isHeldResult = Boolean(
    isGradedResult && feedbackQuestionId && releasedFeedbackId !== feedbackQuestionId,
  );
  /**
   * Which question's "why?" explanation is open. Keyed by question id so a new question starts
   * collapsed and an old open explanation never leaks onto the next feedback.
   */
  const [whyOpenFor, setWhyOpenFor] = useState<string | null>(null);
  const whyOpen = whyOpenFor === feedbackQuestionId && Boolean(feedbackQuestionId);
  const toggleWhy = () =>
    setWhyOpenFor((current) => (current === feedbackQuestionId ? null : feedbackQuestionId));
  /** Hint state is keyed by question id so a new question starts collapsed. */
  const hintOpen = hintState.open && hintState.id === questionId;
  const toggleHint = () =>
    setHintState((current) => ({
      id: questionId,
      open: !(current.id === questionId && current.open),
    }));

  // Leaving the level (back, done, route change) must silence the read-aloud immediately.
  useEffect(() => stopNarration, []);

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
      playCue('reward');
    }
  }, [session]);

  useEffect(() => {
    // An open explanation holds the screen so the child can finish reading: the auto-advance timer
    // is cancelled and restarted only once the explanation is closed.
    if (!isHeldResult || !feedback || whyOpen) {
      return;
    }
    let cancelled = false;
    autoAdvanceTimer.current = setTimeout(() => {
      // Let the spoken feedback finish before moving to the next question.
      if (!isNarrating()) {
        setReleasedFeedbackId(feedback.questionId);
        return;
      }
      void whenNarrationIdle().then(() => {
        if (!cancelled) {
          setReleasedFeedbackId(feedback.questionId);
        }
      });
    }, RESULT_HOLD_MS);
    return () => {
      cancelled = true;
      if (autoAdvanceTimer.current) {
        clearTimeout(autoAdvanceTimer.current);
      }
    };
  }, [isHeldResult, feedback, releasedFeedbackId, whyOpen]);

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
          <GameTopBar progress={0} onBack={onBack} progressTestID="completion-progress" />
          {header}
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
                    glowStyle({ color: colors.accentSun, radius: 12, opacity: 0.16 }),
                  ]}
                >
                  <Text variant="heading" color="text">
                    {session.score}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    Score
                  </Text>
                </View>
                <View
                  style={[
                    styles.metric,
                    glowStyle({ color: colors.accentLeaf, radius: 12, opacity: 0.16 }),
                  ]}
                >
                  <Text variant="heading" color="text">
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
            keyboardShouldPersistTaps="handled"
          >
            <GameTopBar
              progress={(heldIndex + 1) / session.questions.length}
              onBack={onBack}
              progressTestID="question-progress"
            />
            {header}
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
                hintOpen={hintOpen}
              />
              {/* Feedback sits right under the question: below the answers it fell off small screens. */}
              <FeedbackBanner
                key={feedback.questionId}
                correct={feedback.correct}
                questionId={feedback.questionId}
                explanation={heldQuestion.explanation}
                whyOpen={whyOpen}
                onToggleWhy={toggleWhy}
              />
              <QuestionOptions
                kind={heldQuestion.kind}
                displayedOptions={displayOptions(heldQuestion, visit * 1000 + heldIndex)}
                onSubmit={() => {}}
                disabled
              />
            </Reveal>
          </ScrollView>
          {showBurst ? (
            <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="correct-burst">
              <ConfettiBurst key={`${session.id}:${feedback.questionId}`} />
              {feedback.correct ? (
                <FlowerBurst
                  key={`flowers:${session.id}:${feedback.questionId}`}
                  testID="correct-burst-flowers"
                />
              ) : null}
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
        <GameTopBar
          progress={session.currentIndex / session.questions.length}
          onBack={onBack}
          hintLabel={hintOpen ? 'Hide hint' : 'Show hint'}
          hintVisible={hintOpen}
          onHint={question.hint ? toggleHint : undefined}
        />
        {header}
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
            hintOpen={hintOpen}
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

function QuestionScene({
  visual,
  prompt,
  kind,
  gameName,
  questionIndex,
  questionCount,
  correct,
  hint,
  hintOpen,
}: {
  visual?: QuestionVisualDefinition;
  prompt: string;
  kind: string;
  gameName: string;
  questionIndex: number;
  questionCount: number;
  correct: boolean | null;
  hint?: string;
  hintOpen: boolean;
}) {
  const tone =
    correct === null
      ? QUESTION_TONES[kind === 'open' ? 'open' : kind === 'pick-many' ? 'pickMany' : 'pickOne']
      : correct
        ? colors.accentLeaf
        : colors.danger;
  const preReader = usePreReaderStore((state) => state.enabled);
  useEffect(() => {
    // Pre-reader mode always reads the question: the words on screen are not the way in.
    // Queued, so it never cuts off the praise/encouragement that is still being spoken.
    narrate(prompt, preReader, true);
  }, [prompt, preReader]);

  return (
    <GlowCard tone={tone}>
      <Pressable
        onPress={() => narrate(prompt, true)}
        accessibilityRole="button"
        accessibilityLabel="Read the question aloud"
        hitSlop={8}
        style={styles.speakerButton}
        testID="read-aloud"
      >
        <Text variant="heading">🔊</Text>
      </Pressable>
      <Text variant="caption" style={styles.sceneMeta} numberOfLines={1}>
        {gameName} · Question {questionIndex + 1} of {questionCount}
      </Text>
      {visual && (visual.animation || visual.emoji || resolveQuestionVisual(visual.assetId)) ? (
        <View style={styles.sceneVisual}>
          <QuestionVisual visual={visual} />
        </View>
      ) : null}
      <Text variant="heading" style={styles.scenePrompt}>
        {prompt}
      </Text>
      {hint && hintOpen ? (
        <Reveal>
          <View style={styles.hintBody} testID="question-hint">
            <Text variant="body" style={styles.hintText}>
              {hint}
            </Text>
          </View>
        </Reveal>
      ) : null}
    </GlowCard>
  );
}

function QuestionVisual({ visual }: { visual?: QuestionVisualDefinition }) {
  if (!visual) {
    return null;
  }

  if (visual.animation) {
    return <AnimatedVisual animation={visual.animation} />;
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

function FeedbackBanner({
  correct,
  questionId,
  explanation,
  whyOpen = false,
  onToggleWhy,
}: {
  correct: boolean;
  questionId: string;
  /** Authored reasoning behind the correct answer, shown on demand and only for a correct answer. */
  explanation?: string;
  whyOpen?: boolean;
  onToggleWhy?: () => void;
}) {
  const label = correct ? praisePhraseFor(questionId) : 'Not quite — keep going!';
  const color = correct ? colors.accentLeaf : colors.danger;

  useEffect(() => {
    announce(feedbackAnnouncement(correct), correct ? 'success' : 'error');
    void getHapticsService().notification(correct ? 'success' : 'error');
    playCue(correct ? 'correct' : 'wrong');
    narrate(correct ? label : encouragementFor(questionId));
  }, [correct, questionId]);

  if (correct) {
    return (
      <Pulse active retriggerId={questionId} style={styles.feedbackWrap}>
        <View style={[styles.feedback, styles.feedbackCorrect, { borderColor: color }]}>
          <View pointerEvents="none" style={styles.flowerLayer}>
            <FlowerBurst testID="correct-flowers" />
          </View>
          <View style={styles.feedbackCorrectRow}>
            <Text style={styles.flowerBadge} testID="feedback-flower">
              🌸
            </Text>
            <Text variant="heading" color="text" testID="feedback-label">
              {label}
            </Text>
          </View>
          {explanation ? (
            <View style={styles.whySection}>
              <Pressable
                onPress={onToggleWhy}
                disabled={!onToggleWhy}
                role="button"
                accessibilityLabel={whyOpen ? 'Hide explanation' : 'Why'}
                testID="why-button"
              >
                <Text variant="body" color="accentLeaf" testID="why-toggle-label">
                  {whyOpen ? 'Why? (hide)' : 'Why?'}
                </Text>
              </Pressable>
              {whyOpen ? (
                <Text variant="body" color="text" testID="why-explanation">
                  {explanation}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </Pulse>
    );
  }

  return (
    <Shake active retriggerId={questionId} style={styles.feedbackWrap}>
      <View style={[styles.feedback, { borderColor: color }]}>
        <Text variant="heading" color="danger" testID="feedback-label">
          {label}
        </Text>
        <Text variant="body" color="text" testID="feedback-encouragement">
          {encouragementFor(questionId)}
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
  disabled = false,
}: {
  kind: string;
  displayedOptions: string[];
  feedback?: AnswerFeedback | null;
  onSubmit: (answer: unknown) => void;
  disabled?: boolean;
}) {
  const [picked, setPicked] = useState<number[]>([]);
  const [textAnswer, setTextAnswer] = useState('');
  const preReader = usePreReaderStore((state) => state.enabled);
  const [heardIndex, setHeardIndex] = useState<number | null>(null);

  /** Pre-reader: the first tap says the option aloud, a second tap on it is the answer. */
  const chooseOne = (option: string, index: number) => {
    if (!preReader || heardIndex === index) {
      onSubmit(option);
      return;
    }
    setHeardIndex(index);
    narrate(spokenOption(option), true);
  };

  if (kind === 'open') {
    return (
      <View style={styles.stack}>
        <TextInput
          value={textAnswer}
          onChangeText={setTextAnswer}
          editable={!disabled}
          placeholder="Type your answer"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Type your answer"
          style={styles.input}
          testID="game-open-input"
        />
        <Button
          label="Submit"
          disabled={disabled || textAnswer.trim().length === 0}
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
        <AnswerGrid options={displayedOptions}>
          {(option, index) => (
            <AnswerButton
              key={`${option}:${index}`}
              label={option}
              glyph={preReader ? optionGlyph(option) : null}
              hideBadge={preReader}
              selected={preReader && heardIndex === index}
              index={index}
              disabled={disabled}
              onPress={() => chooseOne(option, index)}
              testID={`game-option-${index}`}
            />
          )}
        </AnswerGrid>
      </View>
    );
  }

  if (kind === 'sequence') {
    return (
      <SequenceOptions
        displayedOptions={displayedOptions}
        feedback={feedback}
        onSubmit={onSubmit}
        disabled={disabled}
      />
    );
  }

  const toggle = (index: number) => {
    if (preReader && !picked.includes(index)) {
      narrate(spokenOption(displayedOptions[index]), true);
    }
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
      <AnswerGrid options={displayedOptions}>
        {(option, index) => {
          const selected = picked.includes(index);
          return (
            <AnswerButton
              key={`${option}:${index}`}
              label={option}
              glyph={preReader ? optionGlyph(option) : null}
              hideBadge={preReader}
              index={index}
              selected={selected}
              trailing={selected ? '✓' : null}
              disabled={disabled}
              accessibilityState={{ selected }}
              onPress={() => toggle(index)}
              testID={`game-option-${index}`}
            />
          );
        }}
      </AnswerGrid>
      <Button
        label="Submit"
        disabled={disabled || picked.length === 0}
        onPress={() => onSubmit(pickedValues)}
      />
    </View>
  );
}

/**
 * Two-column answer tiles for short option sets, single column for long ones. The cells are
 * shrinkable and percentage-based, so a long option wraps inside its own cell rather than pushing
 * the row past the container width.
 */
function AnswerGrid({
  options,
  children,
}: {
  options: string[];
  children: (option: string, index: number) => React.ReactNode;
}) {
  const columns = options.length <= 4 ? 2 : 1;
  return (
    <View style={columns === 2 ? styles.grid : styles.stack} testID="answer-grid">
      {options.map((option, index) => (
        <View key={`${option}:${index}`} style={columns === 2 ? styles.gridCell : styles.stackCell}>
          {children(option, index)}
        </View>
      ))}
    </View>
  );
}

function SequenceOptions({
  displayedOptions,
  feedback,
  onSubmit,
  disabled = false,
}: {
  displayedOptions: string[];
  feedback?: AnswerFeedback | null;
  onSubmit: (answer: unknown) => void;
  disabled?: boolean;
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
      <AnswerGrid options={displayedOptions}>
        {(option, index) => {
          const position = built.indexOf(index);
          const selected = position >= 0;
          return (
            <AnswerButton
              key={`${option}:${index}`}
              label={option}
              index={index}
              selected={selected}
              trailing={selected ? String(position + 1) : null}
              trailingTestID={selected ? 'sequence-position' : undefined}
              disabled={disabled}
              accessibilityState={{ selected }}
              onPress={() => toggle(index)}
              testID={`game-option-${index}`}
            />
          );
        }}
      </AnswerGrid>
      <Button label="Submit" disabled={disabled || built.length === 0} onPress={submit} />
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  gridCell: {
    // `flexBasis` in percent plus the gap divides the row cleanly; `width: '48%'` overflowed once a
    // long label could not shrink. `minWidth: 0` + `flexShrink: 1` keep the cell inside the row.
    flexBasis: '47%',
    minWidth: 0,
    flexShrink: 1,
    flexGrow: 1,
  },
  stackCell: {
    minWidth: 0,
    flexShrink: 0,
  },
  speakerButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  sceneMeta: {
    color: hexToRgba(palette.gameSnow, 0.6),
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  sceneVisual: {
    backgroundColor: hexToRgba(palette.gameAbyss, 0.55),
    borderWidth: 1.5,
    borderColor: hexToRgba(palette.gameBlueBright, 0.35),
    borderRadius: radii.xl,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    marginBottom: spacing.md,
    ...glowStyle({ color: palette.gameBlue, radius: 18, opacity: 0.28 }),
  },
  scenePrompt: {
    textAlign: 'center',
    color: palette.gameSnow,
  },
  visual: {
    width: '100%',
    height: 196,
  },
  emojiDisc: {
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 2,
    borderColor: hexToRgba(palette.gameSnow, 0.25),
    backgroundColor: hexToRgba(palette.gameNavyLight, 0.7),
    alignItems: 'center',
    justifyContent: 'center',
  },
  visualEmoji: {
    fontSize: 72,
    textAlign: 'center',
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
  feedbackCorrect: {
    backgroundColor: hexToRgba(palette.leaf, 0.16),
  },
  flowerLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  flowerFeedbackLabel: {
    textAlign: 'center',
  },
  feedbackCorrectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  flowerBadge: {
    fontSize: 20,
  },
  whySection: {
    marginTop: spacing.xs,
    gap: spacing.xs,
    alignSelf: 'flex-start',
  },
  spacer: {
    marginTop: spacing.lg,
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
  hintBody: {
    backgroundColor: hexToRgba(palette.gameNavyLight, 0.75),
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameBlueBright, 0.4),
    borderRadius: radii.lg,
    padding: spacing.md,
    alignSelf: 'stretch',
  },
  hintText: {
    color: palette.gameSnow,
    textAlign: 'center',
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
