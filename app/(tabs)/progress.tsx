import { StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { useContentPack } from '@/data';
import { ErrorState, LoadingState } from '@/components/state-views';
import { Card } from '@/design-system/Card';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { useActiveChild } from '@/parents';
import { achievementsEarned, unlockedLevelCount, totalLevelCount } from '@/progression';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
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

  return (
    <Screen>
      <Text variant="heading">Progress</Text>
      <Text variant="caption" color="textMuted">
        {progress.totalXp} XP · {progress.totalStars} stars
      </Text>
      {!hasPlays ? (
        <Text variant="caption" color="textMuted">
          Play your first game and progress appears here.
        </Text>
      ) : null}

      <View style={styles.section}>
        <Text variant="label">Games</Text>
        {pack.games.map((game) => {
          const gameProgress = progress.games[game.id];
          const stars = gameProgress
            ? Math.max(0, ...Object.values(gameProgress.levels).map((level) => level.bestStars))
            : 0;
          const plays = gameProgress?.plays ?? 0;
          const unlocked = unlockedLevelCount(pack, progress, game.id);
          const total = totalLevelCount(pack, game.id);
          return (
            <Card key={game.id}>
              <Text variant="label">{game.name}</Text>
              <Text variant="caption" color="textMuted">
                {`${stars} of 3 stars · ${plays} play${plays === 1 ? '' : 's'} · levels ${unlocked} of ${total}`}
              </Text>
            </Card>
          );
        })}
      </View>

      <View style={styles.section}>
        <Text variant="label">Achievements</Text>
        {pack.achievements.length === 0 ? (
          <Text variant="caption" color="textMuted">
            Achievements arrive with the content pack.
          </Text>
        ) : null}
        {earned.map((achievement) => (
          <Card key={achievement.id}>
            <Text variant="label">{achievement.name}</Text>
            <Text variant="caption" color="textMuted">
              {achievement.description}
            </Text>
          </Card>
        ))}
        {lockedAchievements.map((achievement) => (
          <Text key={achievement.id} variant="caption" color="textMuted">
            {achievement.name} — locked
          </Text>
        ))}
      </View>

      <View style={styles.section}>
        <Text variant="label">Skills</Text>
        {pack.skills.map((skill) => {
          const practice = progress.skills[skill.id];
          const accuracy =
            practice && practice.total > 0
              ? Math.round((practice.correct / practice.total) * 100)
              : null;
          return (
            <Text key={skill.id} variant="body">
              {skill.name} · {practice?.plays ?? 0} play
              {(practice?.plays ?? 0) === 1 ? '' : 's'}
              {accuracy !== null ? ` · ${accuracy}% accurate` : ''}
            </Text>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
});
