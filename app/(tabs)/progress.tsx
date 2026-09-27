import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { useContentPack } from '@/data';
import { ErrorState, LoadingState } from '@/components/state-views';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { GlowCard } from '@/game-ui/GlowCard';
import { LevelDots } from '@/game-ui/LevelDots';
import { ProgressRing } from '@/game-ui/ProgressRing';
import { SkillPill } from '@/game-ui/SkillPill';
import { gameGlyph } from '@/game-ui/meta';
import { useActiveChild } from '@/parents';
import { achievementsEarned, unlockedLevelCount, totalLevelCount } from '@/progression';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { colors } from '@/theme/colors';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export default function ProgressTab() {
  const contentPack = useContentPack();
  const { activeChildId } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const isHydrated = useProgressionStore((state) => state.isHydrated);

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
  const earned = achievementsEarned(pack, progress);
  const earnedKeys = new Set(earned.map((achievement) => achievement.key));
  const lockedAchievements = pack.achievements.filter(
    (achievement) => !earnedKeys.has(achievement.key),
  );
  const hasPlays = Object.values(progress.games).some((game) => game.plays > 0);
  const maxStars = pack.games.reduce((sum, game) => sum + totalLevelCount(pack, game.id) * 3, 0);
  const starsProgress = maxStars > 0 ? progress.totalStars / maxStars : 0;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text variant="heading">Progress</Text>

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
              <Text variant="title" color="accentSun">
                {progress.totalStars}
              </Text>
            </ProgressRing>
            <View style={styles.heroInfo}>
              <Text variant="heading">{progress.totalXp} XP</Text>
              <Text variant="caption" color="textMuted">
                {progress.totalXp} XP · {progress.totalStars} stars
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
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  section: {
    gap: spacing.sm,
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
});
