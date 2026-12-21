import { useRouter } from 'expo-router';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { AdventureCard } from '@/components/AdventureCard';
import { explainRecommendation, recommendLevel } from '@/adaptive';
import { isPremiumGame, isEntitled, useBillingStore } from '@/billing';
import { EmptyState, LoadingState } from '@/components/state-views';
import { useContentPack } from '@/data';
import { Screen } from '@/design-system/Screen';
import { useScrollToTopOnFocus } from '@/design-system/useScrollToTopOnFocus';
import { Text } from '@/design-system/Text';
import { courseArtFor } from '@/game-ui/courseArt';
import { GlowCard } from '@/game-ui/GlowCard';
import { LevelStrip } from '@/game-ui/LevelStrip';
import { SkillPill } from '@/game-ui/SkillPill';
import { gameGlyph, skillColor, skillOf } from '@/game-ui/meta';
import { totalLevelCount, unlockedLevelCount } from '@/progression';
import { levelsForGame } from '@/game';
import { useActiveChild } from '@/parents';
import { useAdventureJournal } from '@/state/adventureHooks';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { colors } from '@/theme/colors';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';

export default function DiscoverTab() {
  const scrollRef = useScrollToTopOnFocus();
  const router = useRouter();
  const contentPack = useContentPack();
  const { activeChildId } = useActiveChild();
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const owned = useBillingStore((state) => state.owned);
  const journal = useAdventureJournal();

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
          title="Adventures arrive in a later stage"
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
          title="Adventures arrive in a later stage"
          message="Head to the World tab to see what's ready to explore."
          actionLabel="View World"
          onAction={() => router.push('/world')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headings}>
            <Text variant="title" style={styles.title} testID="discover-title">
              Discover
            </Text>
            <Text variant="caption" style={styles.subtitle}>
              Your story adventures, then every level you have unlocked.
            </Text>
          </View>
        </View>
        {journal.length > 0 ? (
          <View style={styles.storySection} testID="discover-adventures">
            <Text variant="label" style={styles.storyHeading}>
              Story adventures
            </Text>
            {journal.map((entry) => (
              <AdventureCard
                key={entry.adventure.id}
                entry={entry}
                onPress={() =>
                  router.push({
                    pathname: '/adventure/[adventureId]',
                    params: { adventureId: entry.adventure.id },
                  })
                }
                testID={`discover-adventure-${entry.adventure.id}`}
              />
            ))}
          </View>
        ) : null}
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
                <Image
                  source={courseArtFor(game.id)}
                  style={styles.art}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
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
                  <Text variant="caption" color="text" testID="recommendation-note">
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
                <Text variant="label" color="primary">
                  Start adventure →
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    // Leave room for the sign-out control pinned top right.
    paddingRight: 56,
  },
  headings: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    color: palette.gameSnow,
  },
  subtitle: {
    color: colors.textMuted,
  },
  storySection: {
    gap: spacing.md,
  },
  storyHeading: {
    color: colors.textMuted,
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
  art: {
    width: 56,
    height: 56,
  },
  metaRow: {
    // Caption above the level grid: 20 chips need the card's full width to wrap, not half of it.
    flexDirection: 'column',
    alignItems: 'stretch',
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
