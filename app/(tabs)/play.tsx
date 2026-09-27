import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { explainRecommendation, recommendLevel } from '@/adaptive';
import { isPremiumGame, isEntitled, useBillingStore } from '@/billing';
import { EmptyState, LoadingState } from '@/components/state-views';
import { useContentPack } from '@/data';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { GlowCard } from '@/game-ui/GlowCard';
import { LevelStrip } from '@/game-ui/LevelStrip';
import { SkillPill } from '@/game-ui/SkillPill';
import { gameGlyph, skillColor, skillOf } from '@/game-ui/meta';
import { totalLevelCount, unlockedLevelCount } from '@/progression';
import { levelsForGame } from '@/game';
import { useActiveChild } from '@/parents';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export default function PlayTab() {
  const router = useRouter();
  const contentPack = useContentPack();
  const { activeChildId } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const owned = useBillingStore((state) => state.owned);

  if (contentPack.isPending) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (contentPack.isError || !contentPack.data) {
    return (
      <Screen>
        <EmptyState
          title="Games arrive in a later stage"
          message="Head to the World tab to see what's ready to explore."
          actionLabel="View World"
          onAction={() => router.push('/world')}
        />
      </Screen>
    );
  }

  if (contentPack.data.games.length === 0) {
    return (
      <Screen>
        <EmptyState
          title="Games arrive in a later stage"
          message="Head to the World tab to see what's ready to explore."
          actionLabel="View World"
          onAction={() => router.push('/world')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text variant="heading">Play</Text>
        <Text variant="caption" color="textMuted">
          Pick a game and start a level.
        </Text>
        {contentPack.data.games.map((game) => {
          const unlocked = unlockedLevelCount(contentPack.data, progress, game.id);
          const total = totalLevelCount(contentPack.data, game.id);
          const recommendation = recommendLevel(contentPack.data, progress, game.id);
          const premiumLocked =
            isPremiumGame(contentPack.data, game.id) && !isEntitled(game.id, owned);
          const tone = skillColor(game.skillIds);
          const gameProgress = progress.games[game.id];
          const stars = levelsForGame(contentPack.data, game.id).map(
            (level) => gameProgress?.levels[level.id]?.bestStars ?? 0,
          );
          return (
            <GlowCard
              key={game.id}
              tone={tone}
              onPress={() => router.push(`/play/${game.id}`)}
              accessibilityLabel={`Play ${game.name}`}
            >
              <View style={styles.topRow}>
                <View style={[styles.glyph, { borderColor: tone }]}>
                  <Text variant="title">{gameGlyph(game.kind)}</Text>
                </View>
                <View style={styles.info}>
                  <Text variant="heading">{game.name}</Text>
                  <SkillPill skill={skillOf(game.skillIds)} />
                </View>
              </View>
              <View style={styles.metaRow}>
                <Text variant="caption" color="textMuted">
                  Levels {unlocked} of {total}
                </Text>
                <LevelStrip
                  total={total}
                  unlocked={unlocked}
                  current={recommendation?.level.order}
                  tone={tone}
                  stars={stars}
                  testID={`level-strip-${game.id}`}
                  onSelect={(order) => router.push(`/play/${game.id}?level=${order}`)}
                />
              </View>
              {recommendation ? (
                <View style={styles.recommendRow}>
                  <Text variant="caption" color="accentSun" testID="recommendation-note">
                    {explainRecommendation(recommendation)}
                  </Text>
                </View>
              ) : null}
              {premiumLocked ? (
                <View style={styles.recommendRow}>
                  <Text variant="caption" color="textMuted" testID="premium-badge">
                    For parents
                  </Text>
                </View>
              ) : null}
              <View style={styles.cta}>
                <Text variant="label" color="accentSun">
                  Play game →
                </Text>
              </View>
            </GlowCard>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  glyph: {
    width: 64,
    height: 64,
    borderRadius: radii.lg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundAlt,
  },
  info: {
    flex: 1,
    gap: spacing.xxs,
    alignItems: 'flex-start',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  recommendRow: {
    alignItems: 'flex-start',
  },
  cta: {
    alignItems: 'flex-end',
    marginTop: spacing.xxs,
  },
});
