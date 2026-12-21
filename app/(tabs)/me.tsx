import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { useAudioSettings } from '@/audio';
import { usePreReaderStore } from '@/prereader';
import { useOnboardingStore } from '@/onboarding';
import { CharacterSprite, characterForAvatar } from '@/character';
import { selectChildCreations, useCreationStore } from '@/creation';
import { useContentPack } from '@/data';
import { EmptyState, ErrorState, LoadingState } from '@/components/state-views';
import { Button } from '@/design-system/Button';
import { museumArtifacts } from '@/museum';
import {
  achievementsEarned,
  hasTaughtPromptSet,
  totalLevelCount,
  unlockedLevelCount,
  worldResources,
} from '@/progression';
import { TEACH_PROMPT_SETS } from '@/teachSprout';
import { Screen } from '@/design-system/Screen';
import { useScrollToTopOnFocus } from '@/design-system/useScrollToTopOnFocus';
import { Text } from '@/design-system/Text';
import { GlowCard } from '@/game-ui/GlowCard';
import { LevelDots } from '@/game-ui/LevelDots';
import { ProgressRing } from '@/game-ui/ProgressRing';
import { SkillPill } from '@/game-ui/SkillPill';
import { gameGlyph } from '@/game-ui/meta';
import { useActiveChild } from '@/parents';
import type { AgeBand } from '@/parents/types/profile';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { colors } from '@/theme/colors';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

const AGE_BAND_LABELS: Record<AgeBand, string> = {
  early: 'Little Sprout',
  middle: 'Growing Sprout',
  late: 'Big Sprout',
};

export default function MeTab() {
  const scrollRef = useScrollToTopOnFocus();
  const router = useRouter();
  const contentPack = useContentPack();
  const { activeChildId, profile } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const isHydrated = useProgressionStore((state) => state.isHydrated);
  const creations = useCreationStore(
    useShallow((state) => selectChildCreations(state, activeChildId)),
  );
  const preReader = usePreReaderStore((state) => state.enabled);
  const setPreReader = usePreReaderStore((state) => state.setEnabled);
  const replayIntro = useOnboardingStore((state) => state.replay);
  const soundEnabled = useAudioSettings((state) => state.soundEnabled);
  const narrationEnabled = useAudioSettings((state) => state.narrationEnabled);
  const setSoundEnabled = useAudioSettings((state) => state.setSoundEnabled);
  const setNarrationEnabled = useAudioSettings((state) => state.setNarrationEnabled);

  if (contentPack.isPending || !isHydrated) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (contentPack.isError || !contentPack.data) {
    return (
      <Screen>
        <ErrorState error={contentPack.error} onRetry={() => contentPack.refetch()} />
      </Screen>
    );
  }

  const pack = contentPack.data;
  const mascot = profile ? characterForAvatar(profile.avatarId, pack.characters) : null;
  const earned = achievementsEarned(pack, progress);
  const earnedKeys = new Set(earned.map((achievement) => achievement.key));
  const lockedAchievements = pack.achievements.filter(
    (achievement) => !earnedKeys.has(achievement.key),
  );
  const hasPlays = Object.values(progress.games).some((game) => game.plays > 0);
  const maxStars = pack.games.reduce((sum, game) => sum + totalLevelCount(pack, game.id) * 3, 0);
  // The same selector WORLD reads, so the two surfaces cannot show different totals for the same
  // child. Reading `progress.totalStars` here instead would be a second, independent path.
  const resources = worldResources(pack, progress);
  const starsProgress = maxStars > 0 ? resources.stars / maxStars : 0;

  return (
    <Screen>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/*
          ME is the child's own surface: who they are, what they have mastered, and what they have
          made. Progression lives here as a section rather than as a fourth tab, because "how am I
          doing" is a question about the child, not a destination competing with the world.
        */}
        {profile ? (
          <GlowCard tone={colors.primary} testID="me-profile">
            <View style={styles.profileRow}>
              {mascot ? (
                <View style={styles.avatar} testID="me-avatar">
                  <CharacterSprite character={mascot} pack={pack} />
                </View>
              ) : null}
              <View style={styles.profileInfo}>
                <Text variant="heading" testID="me-nickname">
                  {profile.nickname}
                </Text>
                <Text variant="caption" color="textMuted" testID="me-summary">
                  {`${AGE_BAND_LABELS[profile.ageBand]} · ${progress.totalStars} stars · ${earned.length} badges`}
                </Text>
              </View>
            </View>
          </GlowCard>
        ) : (
          <EmptyState
            title="No sprout yet"
            message="Choose or add a child profile to see their world take shape."
            actionLabel="Manage children"
            onAction={() => router.push('/parent')}
          />
        )}

        <Text variant="heading">Your journey</Text>

        <GlowCard tone={colors.accentGrape}>
          <View style={styles.heroRow}>
            <ProgressRing
              progress={starsProgress}
              size={88}
              strokeWidth={8}
              color={colors.accentSun}
              trackColor={colors.surfaceMuted}
              testID="progress-stars-ring"
            >
              <Text variant="title" color="text">
                {resources.stars}
              </Text>
            </ProgressRing>
            <View style={styles.heroInfo}>
              <Text variant="heading">{resources.points} XP</Text>
              <Text variant="caption" color="textMuted" testID="me-totals">
                {`${resources.points} XP · ${resources.stars} stars`}
              </Text>
              {!hasPlays ? (
                <Text variant="caption" color="textMuted">
                  Play your first game and progress appears here.
                </Text>
              ) : (
                <Text variant="caption" color="textMuted">
                  {progress.sessions.length} play{progress.sessions.length === 1 ? '' : 's'} earned
                  this run.
                </Text>
              )}
            </View>
          </View>
        </GlowCard>

        <View style={styles.section}>
          <Text variant="label" color="textMuted">
            Games
          </Text>
          {pack.games.map((game) => {
            const gameProgress = progress.games[game.id];
            const stars = gameProgress
              ? Math.max(0, ...Object.values(gameProgress.levels).map((level) => level.bestStars))
              : 0;
            const plays = gameProgress?.plays ?? 0;
            const unlocked = unlockedLevelCount(pack, progress, game.id);
            const total = totalLevelCount(pack, game.id);
            return (
              <GlowCard key={game.id} tone={colors.primary}>
                <View style={styles.gameRow}>
                  <View style={styles.glyph}>
                    <Text variant="heading">{gameGlyph(game.kind)}</Text>
                  </View>
                  <View style={styles.gameInfo}>
                    <Text variant="label">{game.name}</Text>
                    <Text variant="caption" color="textMuted">
                      {`${stars} of 3 stars · ${plays} play${plays === 1 ? '' : 's'} · levels ${unlocked} of ${total}`}
                    </Text>
                    <LevelDots unlocked={unlocked} total={total} size={8} />
                  </View>
                </View>
              </GlowCard>
            );
          })}
        </View>

        <View style={styles.section}>
          <Text variant="label" color="textMuted">
            Achievements
          </Text>
          {pack.achievements.length === 0 ? (
            <Text variant="caption" color="textMuted">
              Achievements arrive with the content pack.
            </Text>
          ) : null}
          {earned.map((achievement) => (
            <GlowCard key={achievement.id} tone={palette.gold}>
              <Text variant="label">{achievement.name}</Text>
              <Text variant="caption" color="textMuted">
                {achievement.description}
              </Text>
            </GlowCard>
          ))}
          {lockedAchievements.map((achievement) => (
            <View key={achievement.id} style={styles.lockedRow}>
              <Text variant="caption" color="textMuted">
                {achievement.name} — locked
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text variant="label" color="textMuted">
            Skills
          </Text>
          {pack.skills.map((skill) => {
            const practice = progress.skills[skill.id];
            const accuracy =
              practice && practice.total > 0
                ? Math.round((practice.correct / practice.total) * 100)
                : null;
            return (
              <GlowCard key={skill.id} tone={colors.surfaceMuted}>
                <View style={styles.skillRow}>
                  <SkillPill skill={skill.key} />
                  <Text variant="caption" color="textMuted">
                    {practice?.plays ?? 0} play
                    {(practice?.plays ?? 0) === 1 ? '' : 's'}
                    {accuracy !== null ? ` · ${accuracy}% accurate` : ''}
                  </Text>
                </View>
              </GlowCard>
            );
          })}
        </View>
        <View style={styles.section}>
          <Text variant="label" color="textMuted">
            Sound
          </Text>
          <GlowCard tone={colors.surfaceMuted}>
            <View style={styles.teachRow}>
              <Text variant="label">Sound effects</Text>
              <Switch
                value={soundEnabled}
                onValueChange={setSoundEnabled}
                accessibilityLabel="Sound effects"
                testID="toggle-sound"
              />
            </View>
            <View style={styles.teachRow}>
              <Text variant="label">Read questions aloud</Text>
              <Switch
                value={narrationEnabled}
                onValueChange={setNarrationEnabled}
                accessibilityLabel="Read questions aloud"
                testID="toggle-narration"
              />
            </View>
            <View style={styles.teachRow}>
              <View style={styles.teachInfo}>
                <Text variant="label">Picture and voice mode</Text>
                <Text variant="caption" color="textMuted">
                  For little ones: pictures on answers, and tap to hear before choosing.
                </Text>
              </View>
              <Switch
                value={preReader}
                onValueChange={setPreReader}
                accessibilityLabel="Picture and voice mode"
                testID="toggle-prereader"
              />
            </View>
          </GlowCard>
          <Button label="Meet Sprout again" variant="secondary" onPress={replayIntro} />
        </View>

        <View style={styles.section}>
          <Text variant="label" color="textMuted">
            Quests
          </Text>
          <Button label="Real-world quests" onPress={() => router.push('/quests')} />
        </View>

        <View style={styles.section}>
          <Text variant="label" color="textMuted">
            Teach a sprout back
          </Text>
          {TEACH_PROMPT_SETS.map((set) => (
            <GlowCard key={set.id} tone={colors.surfaceMuted}>
              <View style={styles.teachRow}>
                <View style={styles.teachInfo}>
                  <Text variant="label">{set.title}</Text>
                  <Text variant="caption" color="textMuted">
                    {hasTaughtPromptSet(progress, set.id)
                      ? 'Taught back — brilliant!'
                      : 'Teach what you learned to someone you know.'}
                  </Text>
                </View>
                <Button label="Teach" variant="secondary" onPress={() => router.push('/teach')} />
              </View>
            </GlowCard>
          ))}
        </View>

        <View style={styles.section}>
          <Text variant="label" color="textMuted">
            Made by you
          </Text>
          {creations.length === 0 ? (
            <Text variant="caption" color="textMuted">
              Nothing made yet — the Wonder Workshop is where your ideas become keepsakes.
            </Text>
          ) : (
            creations.slice(0, 3).map((creation) => (
              <GlowCard key={creation.id} tone={colors.accentLeaf}>
                <Text variant="label">{creation.title}</Text>
                <Text variant="caption" color="textMuted">
                  {creation.kind} from {creation.packName}
                </Text>
              </GlowCard>
            ))
          )}
          <Button label="Open the Wonder Workshop" onPress={() => router.push('/workshop')} />
        </View>

        <View style={styles.section}>
          <Text variant="label" color="textMuted">
            Knowledge Museum
          </Text>
          <GlowCard tone={colors.accentGrape}>
            <Text variant="label">
              {museumArtifacts(pack, progress).length} artifact
              {museumArtifacts(pack, progress).length === 1 ? '' : 's'} collected
            </Text>
            <Text variant="caption" color="textMuted">
              Every sprout, badge and reward you gather lives here.
            </Text>
          </GlowCard>
          <Button
            label="Visit the museum"
            variant="secondary"
            onPress={() => router.push('/museum')}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    // Clears the sign-out control pinned top right.
    paddingTop: 56,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  section: {
    gap: spacing.sm,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    overflow: 'hidden',
    backgroundColor: colors.backgroundAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: spacing.xxs,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  heroInfo: {
    flex: 1,
    gap: spacing.xxs,
  },
  gameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  glyph: {
    width: 54,
    height: 54,
    borderRadius: radii.md,
    backgroundColor: colors.backgroundAlt,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameInfo: {
    flex: 1,
    gap: spacing.xxs,
  },
  lockedRow: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    opacity: 0.85,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  teachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  teachInfo: {
    flex: 1,
    gap: spacing.xxs,
  },
});
