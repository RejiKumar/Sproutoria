import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { characterForAvatar, CharacterSprite } from '@/character';
import { ChildProfileCard } from '@/components/ChildProfileCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/state-views';
import { useContentPack } from '@/data';
import { Screen } from '@/design-system/Screen';
import { Text } from '@/design-system/Text';
import { CategoryCircle } from '@/game-ui/CategoryCircle';
import { GlowCard } from '@/game-ui/GlowCard';
import { LevelDots } from '@/game-ui/LevelDots';
import { ProgressRing } from '@/game-ui/ProgressRing';
import { gameGlyph, skillColor } from '@/game-ui/meta';
import { Float } from '@/motion';
import { selectedWorldFor } from '@/child';
import { totalLevelCount, unlockedLevelCount } from '@/progression';
import { selectPreferences, usePreferencesStore } from '@/state/preferencesStore';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { colors } from '@/theme/colors';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import { useChildProfiles, useActiveChild } from '@/parents';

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
  const selectedWorld = contentPack.data ? selectedWorldFor(contentPack.data, preferences) : null;
  const welcomeCharacter =
    contentPack.data && profile
      ? characterForAvatar(profile.avatarId, contentPack.data.characters)
      : null;
  const welcomeMascot =
    contentPack.data && welcomeCharacter
      ? { character: welcomeCharacter, pack: contentPack.data }
      : null;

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

  const pack = contentPack.data;
  const games = pack?.games ?? [];
  const unlockedLevels = games.reduce(
    (sum, game) => sum + unlockedLevelCount(pack!, progress, game.id),
    0,
  );
  const totalLevels = games.reduce((sum, game) => sum + totalLevelCount(pack!, game.id), 0);
  const levelProgress = totalLevels > 0 ? unlockedLevels / totalLevels : 0;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text variant="caption" color="textMuted">
              Welcome back
            </Text>
            <Text variant="heading">{profile.nickname}&apos;s adventure</Text>
          </View>
          <ProgressRing
            progress={levelProgress}
            size={56}
            strokeWidth={5}
            color={colors.accentSun}
            trackColor={colors.surfaceMuted}
            testID="home-level-ring"
          >
            <Text variant="caption" color="accentSun">
              {unlockedLevels}
            </Text>
          </ProgressRing>
        </View>

        <View style={styles.quickRow}>
          <CategoryCircle
            label="World"
            emoji="🗺️"
            color={colors.accentLeaf}
            onPress={() => router.push('/world')}
          />
          <CategoryCircle
            label="Play"
            emoji="🎮"
            color={colors.accentSun}
            onPress={() => router.push('/play')}
          />
          <CategoryCircle
            label="Progress"
            emoji="🏆"
            color={colors.accentGrape}
            onPress={() => router.push('/progress')}
          />
          <CategoryCircle
            label="Parents"
            emoji="👨‍👩‍👧"
            color={colors.accentSky}
            onPress={() => router.push('/parent')}
          />
        </View>

        {welcomeMascot ? (
          <View style={styles.welcome}>
            <Float testID="home-mascot">
              <CharacterSprite
                character={welcomeMascot.character}
                pack={welcomeMascot.pack}
                size={96}
              />
            </Float>
            <Text variant="heading" style={styles.center}>
              Ready to grow?
            </Text>
            <Text variant="caption" color="textMuted" style={styles.center}>
              Let&apos;s learn, play, and grow together.
            </Text>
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

        {games.length > 0 ? (
          <GlowCard tone={colors.primary} onPress={() => router.push('/play')}>
            <Text variant="heading">Keep going, {profile.nickname}!</Text>
            <Text variant="caption" color="textMuted">
              {unlockedLevels} of {totalLevels} levels unlocked — tap to play a game.
            </Text>
            <Text variant="label" color="accentSun">
              Start playing →
            </Text>
          </GlowCard>
        ) : null}

        <View style={styles.section}>
          <Text variant="label" color="textMuted">
            Recommended activities
          </Text>
          {games.map((game) => {
            const unlocked = unlockedLevelCount(pack!, progress, game.id);
            const total = totalLevelCount(pack!, game.id);
            const tone = skillColor(game.skillIds);
            return (
              <GlowCard
                key={game.id}
                tone={tone}
                onPress={() => router.push(`/play/${game.id}`)}
                accessibilityLabel={`Play ${game.name}`}
              >
                <View style={styles.gameRow}>
                  <View style={[styles.gameGlyph, { borderColor: tone }]}>
                    <Text variant="heading">{gameGlyph(game.kind)}</Text>
                  </View>
                  <View style={styles.gameInfo}>
                    <Text variant="label">{game.name}</Text>
                    <Text variant="caption" color="textMuted">
                      Levels {unlocked} of {total}
                    </Text>
                    <LevelDots unlocked={unlocked} total={total} size={8} />
                  </View>
                  <Text variant="label" color="accentSun">
                    Play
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
    gap: spacing.xxs,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  welcome: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  center: {
    textAlign: 'center',
  },
  section: {
    gap: spacing.sm,
  },
  gameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  gameGlyph: {
    width: 54,
    height: 54,
    borderRadius: radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameInfo: {
    flex: 1,
    gap: spacing.xxs,
  },
});
