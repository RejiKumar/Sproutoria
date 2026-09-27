import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { characterForAvatar, CharacterSprite } from '@/character';
import { ChildProfileCard } from '@/components/ChildProfileCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/state-views';
import { useContentPack } from '@/data';
import type { ContentPack, GameDefinition, GameKind } from '@/data/model/content';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { recommendLevel } from '@/adaptive';
import { levelsForGame } from '@/game';
import { CategoryCircle } from '@/game-ui/CategoryCircle';
import { CourseTile } from '@/game-ui/CourseTile';
import { FeaturedCourseCard } from '@/game-ui/FeaturedCourseCard';
import { courseArtFor } from '@/game-ui/courseArt';
import { Float } from '@/motion';
import { selectedWorldFor } from '@/child';
import { hasPlayedGame, totalLevelCount, unlockedLevelCount } from '@/progression';
import { selectPreferences, usePreferencesStore } from '@/state/preferencesStore';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { palette } from '@/theme/palette';
import { spacing } from '@/theme/spacing';
import { useActiveChild, useChildProfiles } from '@/parents';

function gameOfKind(pack: ContentPack, kind: GameKind): GameDefinition | undefined {
  return pack.games.find((game) => game.kind === kind);
}

function minutesFor(questions: number): number {
  return Math.min(30, Math.max(10, questions * 5));
}

export default function HomeTab() {
  const router = useRouter();
  const contentPack = useContentPack();
  const childProfiles = useChildProfiles();
  const { activeChildId, profile } = useActiveChild();
  const preferences = usePreferencesStore(
    useShallow((state) => selectPreferences(state, activeChildId)),
  );
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const pack = contentPack.data;
  const selectedWorld = pack ? selectedWorldFor(pack, preferences) : null;
  const welcomeCharacter =
    pack && profile ? characterForAvatar(profile.avatarId, pack.characters) : null;

  if (childProfiles.isLoading) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (childProfiles.isError) {
    return (
      <Screen>
        <ErrorState error={childProfiles.error} onRetry={() => childProfiles.refetch()} />
      </Screen>
    );
  }

  if (!profile) {
    return (
      <Screen>
        <EmptyState
          title="Pick a child profile"
          message="Set up or select a child profile in the parent area to start playing."
          actionLabel="Open parent area"
          onAction={() => router.push('/parent')}
        />
      </Screen>
    );
  }

  const games = pack?.games ?? [];
  const recommendations = games
    .map((game) => ({ game, recommendation: recommendLevel(pack!, progress, game.id) }))
    .filter((entry) => entry.recommendation !== null);

  const featured =
    recommendations.find((entry) => entry.recommendation?.reason === 'next') ??
    recommendations.find((entry) => entry.recommendation?.reason === 'first') ??
    recommendations[0] ??
    null;

  const featuredGame = featured?.game ?? null;
  const featuredLevel = featured?.recommendation?.level ?? null;
  const featuredTotal = featuredGame ? totalLevelCount(pack!, featuredGame.id) : 0;
  const featuredCompleted = featuredGame
    ? levelsForGame(pack!, featuredGame.id).filter(
        (level) => (progress.games[featuredGame.id]?.levels[level.id]?.plays ?? 0) > 0,
      ).length
    : 0;
  const featuredProgress = featuredTotal > 0 ? featuredCompleted / featuredTotal : 0;

  const recommended = games.filter((game) => game.id !== featuredGame?.id);
  const booksGame = pack ? gameOfKind(pack, 'word-adventure') : undefined;
  const quizGame = pack ? gameOfKind(pack, 'science-lab') : undefined;
  const writingGame = pack ? gameOfKind(pack, 'pattern-builder') : undefined;

  const goToGame = (game: GameDefinition | undefined) => {
    if (game) {
      router.push(`/play/${game.id}`);
      return;
    }
    router.push('/play');
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.greetingRow}>
          <View style={styles.greeting}>
            <Text variant="title" style={styles.greetingText} testID="home-greeting">
              Hello, {profile.nickname} 👋
            </Text>
          </View>
          {welcomeCharacter && pack ? (
            <Float testID="home-mascot">
              <CharacterSprite character={welcomeCharacter} pack={pack} size={72} />
            </Float>
          ) : null}
        </View>

        <View style={styles.quickRow}>
          <CategoryCircle
            label="Books"
            emoji="📚"
            color={palette.gameGold}
            onPress={() => goToGame(booksGame)}
          />
          <CategoryCircle
            label="Games"
            emoji="🎮"
            color={palette.gameCoral}
            onPress={() => router.push('/play')}
          />
          <CategoryCircle
            label="Quiz"
            emoji="🧠"
            color={palette.gameCyan}
            onPress={() => goToGame(quizGame)}
          />
          <CategoryCircle
            label="Writing"
            emoji="✏️"
            color={palette.gameMint}
            onPress={() => goToGame(writingGame)}
          />
        </View>

        {featuredGame && featuredLevel ? (
          <FeaturedCourseCard
            title={`${featuredGame.name} Course`}
            subtitle={`Level ${featuredLevel.order} · ${
              featured?.recommendation?.reason === 'review' ? 'Keep practising' : 'Continue'
            }`}
            progress={featuredProgress}
            art={courseArtFor(featuredGame.id)}
            accessibilityLabel={`Continue ${featuredGame.name}`}
            testID="home-featured"
            onPress={() => router.push(`/play/${featuredGame.id}?level=${featuredLevel.order}`)}
          />
        ) : null}

        {recommended.length > 0 ? (
          <View style={styles.section}>
            <Text variant="heading" style={styles.sectionTitle}>
              Recommended Course
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tileRow}
            >
              {recommended.map((game) => {
                const level = recommendLevel(pack!, progress, game.id)?.level;
                const total = totalLevelCount(pack!, game.id);
                const unlocked = unlockedLevelCount(pack!, progress, game.id);
                const stars = level
                  ? (progress.games[game.id]?.levels[level.id]?.bestStars ?? 0)
                  : 0;
                return (
                  <CourseTile
                    key={game.id}
                    title={`${game.name} Course`}
                    caption={`Level ${level?.order ?? 1} • ${minutesFor(
                      level ? level.questionIds.length : 5,
                    )} minutes`}
                    art={courseArtFor(game.id)}
                    stars={hasPlayedGame(progress, game.id) ? stars : undefined}
                    accessibilityLabel={`Play ${game.name}, ${unlocked} of ${total} levels`}
                    testID={`home-course-${game.id}`}
                    onPress={() => router.push(`/play/${game.id}`)}
                  />
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        <ChildProfileCard
          nickname={profile.nickname}
          avatarId={profile.avatarId}
          ageBand={profile.ageBand}
          worldName={selectedWorld?.name ?? null}
          pack={pack ?? null}
          onStart={() => router.push('/play')}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  greeting: {
    flex: 1,
    alignItems: 'center',
  },
  greetingText: {
    color: palette.gameSnow,
    textAlign: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    color: palette.gameSnow,
  },
  tileRow: {
    gap: spacing.md,
    paddingRight: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xs,
  },
});
