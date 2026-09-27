import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { recommendLevel } from '@/adaptive';
import { selectedWorldFor } from '@/child';
import { useContentPack } from '@/data';
import { ErrorState, LoadingState } from '@/components/state-views';
import { WorldMap } from '@/components/WorldMap';
import { Text } from '@/design-system/Text';
import { Screen } from '@/design-system/Screen';
import { gameGlyph, skillAreaEmoji, skillAreaLabel, skillColor, skillOf } from '@/game-ui/meta';
import { useActiveChild } from '@/parents';
import { hasPlayedGame } from '@/progression';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { selectPreferences, usePreferencesStore } from '@/state/preferencesStore';
import { colors } from '@/theme/colors';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import { buildWorldState } from '@/world';

export default function WorldTab() {
  const router = useRouter();
  const contentPack = useContentPack();
  const { activeChildId } = useActiveChild();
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
  const skillCount = pack?.skills.length ?? 0;
  const gameCount = pack?.games.length ?? 0;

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
  const currentGameId = games.find((game) => {
    const recommendation = recommendLevel(pack!, progress, game.id);
    return recommendation?.reason === 'first' || recommendation?.reason === 'next';
  })?.id;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text variant="heading">World</Text>
        <Text variant="caption" color="textMuted">
          {skillCount} skills · {gameCount} games ready to explore.
        </Text>

        {games.length > 0 ? (
          <View style={styles.path}>
            <Text variant="label" color="textMuted">
              Adventure path
            </Text>
            <View style={styles.areas}>
              {(pack?.skills ?? []).map((skill) => {
                const skillGames = games.filter((game) => skillOf(game.skillIds) === skill.key);
                if (skillGames.length === 0) {
                  return null;
                }
                return (
                  <View key={skill.id} style={styles.area}>
                    <View style={styles.areaHeader}>
                      <View
                        style={[
                          styles.areaBadge,
                          { borderColor: skillColor(skillGames[0].skillIds) },
                        ]}
                      >
                        <Text variant="label">{skillAreaEmoji(skillGames[0].skillIds)}</Text>
                      </View>
                      <Text variant="label">{skillAreaLabel(skillGames[0].skillIds)}</Text>
                    </View>
                    <View style={styles.nodes}>
                      {skillGames.map((game, index) => {
                        const tone = skillColor(game.skillIds);
                        const played = hasPlayedGame(progress, game.id);
                        const current = game.id === currentGameId;
                        const isLast = index === skillGames.length - 1;
                        return (
                          <View key={game.id} style={styles.nodeSlot}>
                            <View style={styles.nodeLineWrap}>
                              {!isLast ? <View style={styles.nodeLine} /> : null}
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Play ${game.name}`}
                                onPress={() => router.push(`/play/${game.id}`)}
                              >
                                <View
                                  style={[
                                    styles.node,
                                    { borderColor: tone },
                                    played
                                      ? [{ backgroundColor: hexToRgba(tone, 0.35) }]
                                      : [{ backgroundColor: colors.surfaceMuted }],
                                    current
                                      ? glowStyle({ color: tone, radius: 18, opacity: 0.9 })
                                      : undefined,
                                  ]}
                                >
                                  <Text variant="title" style={styles.nodeGlyph}>
                                    {gameGlyph(game.kind)}
                                  </Text>
                                  {played ? (
                                    <View style={[styles.check, { borderColor: tone }]}>
                                      <Text variant="caption" color="textInverse">
                                        ✓
                                      </Text>
                                    </View>
                                  ) : null}
                                </View>
                              </Pressable>
                            </View>
                            <Text variant="caption" color="textMuted" numberOfLines={1}>
                              {game.name}
                            </Text>
                            <Text
                              variant="caption"
                              color={current ? 'accentSun' : 'textMuted'}
                              accessibilityLabel={current ? 'Play now' : undefined}
                            >
                              {current ? 'Play!' : played ? 'Done' : ''}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        <WorldMap worldName={world.name} state={worldState} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center' },
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  path: { width: '100%', gap: spacing.md },
  areas: { gap: spacing.lg },
  area: { gap: spacing.sm },
  areaHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  areaBadge: {
    width: 34,
    height: 34,
    borderRadius: radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodes: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  nodeSlot: {
    width: 72,
    alignItems: 'center',
    gap: spacing.xxs,
  },
  nodeLineWrap: {
    alignItems: 'center',
  },
  nodeLine: {
    position: 'absolute',
    top: 24,
    left: 36,
    width: spacing.md + 8,
    height: 2,
    backgroundColor: colors.border,
    zIndex: 0,
  },
  node: {
    width: 54,
    height: 54,
    borderRadius: radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeGlyph: {
    fontSize: 24,
  },
  check: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 20,
    height: 20,
    borderRadius: radii.pill,
    borderWidth: 2,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
