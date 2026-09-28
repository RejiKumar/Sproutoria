import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { AdventureDefinition, ContentPack } from '@/data/model/content';
import { Button } from '@/design-system/Button';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { EmptyState } from '@/components/state-views';
import { GameScreen } from '@/components/GameScreen';
import type { AdventureAction } from '@/state/adventureStore';
import type { AnswerFeedback } from '@/state/playSessionStore';
import { GlowCard } from '@/game-ui/GlowCard';
import type { SessionResult, SubmittedAnswer } from '@/game/types';
import {
  resolveAdventureRewards,
  type AdventureStageRun,
  type AdventureState,
} from '@/adventure/runner';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import { hexToRgba } from '@/theme/glow';

export interface AdventureScreenProps {
  pack: ContentPack;
  adventure: AdventureDefinition;
  run: AdventureState | null;
  onBack: () => void;
  dispatch: (event: AdventureAction) => void;
  /** Persist one finished stage into progression (stage summary + session + idempotent awards). */
  onStageComplete: (result: SessionResult) => void;
  /** Persist the completed adventure (idempotent reward grant + completed record). */
  onAdventureComplete: () => void;
}

/**
 * The adventure runtime view. It owns story, stage sequencing, and the choice of *what* the child
 * sees at every phase; the actual question flow is delegated wholesale to `GameScreen` with the
 * stage's real `PlaySession`, exactly as the play route does â€” the adventure never re-implements the
 * game engine and never duplicates an answer path.
 *
 * Progression writes happen only on phase boundaries (a finished stage, a completed finale), mirroring
 * how the play route writes only when a session completes. The reducers that back them are
 * idempotent, and the effect guards below are belt-and-braces, not the safety net.
 */
export function AdventureScreen({
  pack,
  adventure,
  run,
  onBack,
  dispatch,
  onStageComplete,
  onAdventureComplete,
}: AdventureScreenProps) {
  const recordedStageIds = useRef<Set<string>>(new Set());
  const recordedCompletion = useRef(false);

  useEffect(() => {
    if (!run || run.phase !== 'stage-start') {
      return;
    }
    dispatch({ type: 'begin-questions' });
  }, [dispatch, run?.phase]);

  useEffect(() => {
    if (!run || run.phase !== 'stage-complete' || !run.lastResult) {
      return;
    }
    const id = run.lastResult.sessionId;
    if (recordedStageIds.current.has(id)) {
      return;
    }
    recordedStageIds.current.add(id);
    onStageComplete(run.lastResult);
  }, [onStageComplete, run]);

  useEffect(() => {
    if (!run || run.phase !== 'complete') {
      return;
    }
    if (recordedCompletion.current) {
      return;
    }
    recordedCompletion.current = true;
    onAdventureComplete();
  }, [onAdventureComplete, run?.phase]);

  if (!run) {
    return (
      <Screen>
        <EmptyState title="Adventure missing" message="This adventure could not be found." />
      </Screen>
    );
  }

  const current = run.current;

  switch (run.phase) {
    case 'not-started':
      return (
        <Screen>
          <View style={styles.content}>
            <Text variant="title" style={styles.title} testID="adventure-title">
              {adventure.title}
            </Text>
            <Text variant="body" color="textMuted" style={styles.framing}>
              {adventure.framing}
            </Text>
            <GlowCard testID="adventure-stages">
              <Text variant="label" style={styles.sectionLabel}>
                Story stages
              </Text>
              {adventure.stages.map((stage, index) => (
                <View key={stage.id} style={styles.stageRow}>
                  <View style={styles.stageNumber}>
                    <Text variant="caption" style={styles.stageNumberText}>
                      {index + 1}
                    </Text>
                  </View>
                  <View style={styles.stageInfo}>
                    <Text variant="body" style={styles.stageTitle}>
                      {stage.title}
                    </Text>
                    {stage.narrative ? (
                      <Text variant="caption" color="textMuted" style={styles.stageNarrative}>
                        {stage.narrative}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </GlowCard>
            <Button label="Begin adventure" onPress={() => dispatch({ type: 'start' })} />
          </View>
        </Screen>
      );

    case 'stage-start':
      return (
        <Screen>
          <View style={styles.content}>
            <Text variant="heading" style={styles.title}>
              {current?.title ?? adventure.title}
            </Text>
          </View>
        </Screen>
      );

    case 'awaiting-answers': {
      if (!current) {
        return <Screen />;
      }
      const lastEvaluation = run.lastEvaluation
        ? wrapEvaluation(run.lastEvaluation, run)
        : undefined;
      return (
        <GameScreen
          session={current.session}
          pending={false}
          error={null}
          feedback={lastEvaluation}
          onRetry={() => undefined}
          onSubmitAnswer={(answer) =>
            dispatch({ type: 'submit-answer', answer: answer as SubmittedAnswer })
          }
          onDone={() => undefined}
          onBack={onBack}
          header={
            <StageNarrative run={current} stageIndex={run.stageIndex} stageCount={run.stageCount} />
          }
        />
      );
    }

    case 'stage-complete': {
      // The reducer refuses to advance past the last stage: once every authored stage has a summary,
      // the only route onward is the explicit `enter-finale`. The button names that route so a child
      // finishing the final stage is never stranded on a stage that has nowhere left to go.
      const isLastStage = run.stageIndex >= run.stageCount - 1;
      return (
        <Screen>
          <View style={styles.content}>
            <Text variant="title" style={styles.title} testID="stage-complete-title">
              Stage complete
            </Text>
            <GlowCard testID="stage-summary">
              <Text variant="heading" style={styles.stageTitle}>
                {current?.title ?? adventure.title}
              </Text>
              <Text variant="caption" color="textMuted">
                {stageSummaryLine(run)}
              </Text>
            </GlowCard>
            <View style={styles.actions}>
              <Button
                label={isLastStage ? 'Begin the finale' : 'Continue story'}
                onPress={() =>
                  dispatch(isLastStage ? { type: 'enter-finale' } : { type: 'advance' })
                }
              />
              <Button
                variant="secondary"
                label="Restart story"
                onPress={() => dispatch({ type: 'start' })}
              />
            </View>
          </View>
        </Screen>
      );
    }

    case 'finale':
      return (
        <Screen>
          <View style={styles.content}>
            <Text variant="title" style={styles.title}>
              The story comes together
            </Text>
            <Text variant="body" color="textMuted" style={styles.framing}>
              {adventure.framing}
            </Text>
            <GlowCard testID="finale-rewards">
              <Text variant="label" style={styles.sectionLabel}>
                From this adventure
              </Text>
              {resolveAdventureRewards(pack, adventure).map((reward) => (
                <Text key={reward.id} variant="body" style={styles.rewardLine}>
                  {reward.name}
                </Text>
              ))}
            </GlowCard>
            <View style={styles.actions}>
              <Button
                label="Finish the adventure"
                onPress={() => dispatch({ type: 'complete-finale' })}
              />
            </View>
          </View>
        </Screen>
      );

    case 'complete':
      return (
        <Screen>
          <View style={styles.content}>
            <Text variant="title" style={styles.title} testID="adventure-complete-title">
              Adventure complete
            </Text>
            <GlowCard testID="adventure-complete-rewards">
              <Text variant="label" style={styles.sectionLabel}>
                You collected
              </Text>
              {resolveAdventureRewards(pack, adventure).map((reward) => (
                <Text key={reward.id} variant="body" style={styles.rewardLine}>
                  {reward.name}
                </Text>
              ))}
              <Text variant="caption" color="textMuted" style={styles.rewardNote}>
                These stay on your child&apos;s profile, and the world remembers.
              </Text>
            </GlowCard>
            <View style={styles.actions}>
              <Button label="Play again" onPress={() => dispatch({ type: 'start' })} />
              <Button variant="secondary" label="Back to the world" onPress={onBack} />
            </View>
          </View>
        </Screen>
      );

    case 'abandoned':
      return (
        <Screen>
          <View style={styles.content}>
            <Text variant="title" style={styles.title}>
              Story paused
            </Text>
            <Text variant="body" color="textMuted" style={styles.framing}>
              Your stage stays saved, but this story is over until you begin it again.
            </Text>
            <View style={styles.actions}>
              <Button label="Start over" onPress={() => dispatch({ type: 'start' })} />
              <Button variant="secondary" label="Back to the world" onPress={onBack} />
            </View>
          </View>
        </Screen>
      );

    default:
      return <Screen />;
  }
}

function wrapEvaluation(
  evaluation: { correct: boolean; manual?: boolean },
  run: AdventureState,
): AnswerFeedback | undefined {
  const lastAnswered = run.current?.session.questions[run.current.session.currentIndex - 1];
  return {
    correct: evaluation.correct,
    questionId: lastAnswered?.id ?? '',
  };
}

function stageSummaryLine(run: AdventureState): string {
  const reduced = run.stages[run.stages.length - 1];
  if (!reduced) {
    return 'Stage finished.';
  }
  return `${reduced.correct} of ${reduced.total} right Â· ${Math.round(reduced.accuracy * 100)}% accuracy`;
}

function StageNarrative({
  run,
  stageIndex,
  stageCount,
}: {
  run: AdventureStageRun;
  stageIndex: number;
  stageCount: number;
}) {
  return (
    <View style={styles.narrative} testID="stage-narrative">
      <Text variant="caption" color="textMuted" style={styles.narrativeMeta}>
        Story {Math.min(stageIndex + 1, stageCount)} of {stageCount}
      </Text>
      <Text variant="body" style={styles.narrativeTitle}>
        {run.title}
      </Text>
      {run.narrative ? (
        <Text variant="caption" color="textMuted" style={styles.narrativeText}>
          {run.narrative}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    padding: spacing.lg,
  },
  title: {
    color: palette.gameSnow,
  },
  framing: { lineHeight: 22 },
  sectionLabel: {
    color: hexToRgba(palette.gameSnow, 0.8),
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stageNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameBlueBright, 0.5),
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageNumberText: { color: palette.gameBlueBright },
  stageInfo: { flex: 1, gap: spacing.xxs },
  stageTitle: { color: palette.gameSnow },
  stageNarrative: { flexWrap: 'wrap' },
  stageSummary: { gap: spacing.xs },
  actions: { gap: spacing.sm },
  rewardLine: { paddingVertical: spacing.xxs },
  rewardNote: { marginTop: spacing.xs },
  narrative: {
    gap: spacing.xxs,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameGold, 0.5),
    backgroundColor: hexToRgba(palette.gameDeep, 0.4),
    padding: spacing.md,
  },
  narrativeMeta: { color: hexToRgba(palette.gameSnow, 0.66) },
  narrativeTitle: { color: palette.gameGold },
  narrativeText: { flexWrap: 'wrap' },
});
