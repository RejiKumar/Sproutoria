import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { recommendLevel } from '@/adaptive';
import { characterForAvatar } from '@/character';
import { selectedWorldFor } from '@/child';
import { useContentPack } from '@/data';
import { ErrorState, LoadingState } from '@/components/state-views';
import { WorldMap } from '@/components/WorldMap';
import { Text } from '@/design-system/Text';
import { Screen } from '@/design-system/Screen';
import { GameTopBar, RoundControl } from '@/game-ui/GameTopBar';
import { ResourceBar } from '@/game-ui/ResourceBar';
import { AdventurePath, type AdventureNode } from '@/game-ui/AdventurePath';
import { gameGlyph, skillColor } from '@/game-ui/meta';
import { useActiveChild } from '@/parents';
import { hasPlayedGame, levelIsUnlocked, totalLevelCount, unlockedLevelCount } from '@/progression';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { selectPreferences, usePreferencesStore } from '@/state/preferencesStore';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import { buildWorldState } from '@/world';

export default function WorldTab() {
  const router = useRouter();
  const contentPack = useContentPack();
  const { activeChildId, profile } = useActiveChild();
  const preferences = usePreferencesStore(
    useShallow((state) => selectPreferences(state, activeChildId)),
  );
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );

  if (contentPack.isPending) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (contentPack.isError) {
    return (
      <Screen>
        <ErrorState error={contentPack.error} onRetry={() => contentPack.refetch()} />
      </Screen>
    );
  }

  const pack = contentPack.data;
  const world = pack ? selectedWorldFor(pack, preferences) : null;

  if (!world) {
    return (
      <Screen style={styles.center}>
        <Text variant="heading" style={styles.centered}>
          Worlds are on their way
        </Text>
        <Text variant="caption" color="textMuted" style={styles.centered}>
          Worlds for games and learning arrive in a later stage.
        </Text>
      </Screen>
    );
  }

  const worldState = buildWorldState(pack!, world.id, progress.collectedRewardIds);
  const games = pack?.games ?? [];
  const mascot = pack && profile ? characterForAvatar(profile.avatarId, pack.characters) : null;
  const completed = games.filter((game) => hasPlayedGame(progress, game.id));
  const currentGame =
    games.find((game) => {
      const recommendation = recommendLevel(pack!, progress, game.id);
      return recommendation?.reason === 'next' || recommendation?.reason === 'first';
    }) ??
    games[0] ??
    null;

  const nodes: AdventureNode[] = games.map((game) => {
    const recommendation = recommendLevel(pack!, progress, game.id);
    const level = recommendation?.level;
    const played = hasPlayedGame(progress, game.id);
    const unlocked = level ? levelIsUnlocked(pack!, progress, level) : false;
    const isCurrent = game.id === currentGame?.id;
    const state: AdventureNode['state'] = isCurrent
      ? 'current'
      : played
        ? 'done'
        : unlocked
          ? 'open'
          : 'locked';
    const levelNumber = level?.order ?? 1;
    return {
      id: game.id,
      label: game.name,
      glyph: gameGlyph(game.kind),
      caption: isCurrent
        ? 'Play now'
        : played
          ? `${progress.games[game.id]?.levels[level?.id ?? '']?.bestStars ?? 0}/3 stars`
          : unlocked
            ? `Level ${levelNumber}`
            : 'Locked',
      state,
      tone: skillColor(game.skillIds),
    };
  });

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GameTopBar progress={completionFraction(pack!, progress)} onBack={() => router.back()} />
        <View style={styles.header}>
          <View style={styles.headings}>
            <Text variant="title" style={styles.worldName} testID="world-name">
              {world.name}
            </Text>
            <Text variant="caption" style={styles.worldMeta}>
              {unlockedLevelCount(pack!, progress, currentGame?.id ?? games[0]?.id ?? '')} of{' '}
              {totalLevelCount(pack!, currentGame?.id ?? games[0]?.id ?? '')} levels ·{' '}
              {completed.length}/{games.length} games explored
            </Text>
          </View>
          <RoundControl
            glyph="☰"
            label="World options"
            onPress={() => router.push('/play')}
            testID="world-menu"
          />
        </View>

        <ResourceBar
          stars={progress.totalStars}
          xp={progress.totalXp}
          pending={worldState.totalCount - worldState.placedCount}
        />

        <View style={styles.mapShell} testID="world-map-shell">
          <View
            pointerEvents="none"
            style={[
              styles.mapGlow,
              glowStyle({ color: palette.gameBlue, radius: 28, opacity: 0.35 }),
            ]}
          />
          <AdventurePath
            nodes={nodes}
            mascot={mascot && pack ? { character: mascot, pack } : null}
            onPressNode={(id) => router.push(`/play/${id}`)}
          />
        </View>

        <WorldMap worldName={world.name} state={worldState} />
      </ScrollView>
    </Screen>
  );
}

function completionFraction(
  pack: NonNullable<ReturnType<typeof useContentPack>['data']>,
  progress: Parameters<typeof unlockedLevelCount>[1],
): number {
  if (pack.games.length === 0) {
    return 0;
  }
  const total = pack.games.reduce((sum, game) => sum + totalLevelCount(pack, game.id), 0);
  const unlocked = pack.games.reduce(
    (sum, game) => sum + unlockedLevelCount(pack, progress, game.id),
    0,
  );
  return total > 0 ? Math.min(1, unlocked / total) : 0;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center' },
  content: { gap: spacing.md, paddingBottom: spacing.xxl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headings: {
    flex: 1,
    gap: spacing.xxs,
  },
  worldName: {
    color: palette.gameSnow,
  },
  worldMeta: {
    color: hexToRgba(palette.gameSnow, 0.66),
  },
  mapShell: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameBlueBright, 0.25),
    backgroundColor: hexToRgba(palette.gameDeep, 0.45),
    paddingVertical: spacing.lg,
    overflow: 'hidden',
  },
  mapGlow: {
    position: 'absolute',
    top: -60,
    left: '15%',
    right: '15%',
    height: 140,
    borderRadius: radii.pill,
  },
});
