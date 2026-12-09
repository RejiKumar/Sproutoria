import { useRouter } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { AdventureCard } from '@/components/AdventureCard';
import { characterForAvatar, greetingFor, SproutGuide } from '@/character';
import { narrate } from '@/audio';
import { dueCount, ReviewCard, selectReviewState, useReviewStore } from '@/review';
import { selectControls, useControlsStore } from '@/controls/store';
import { selectStreak, StreakCard, useStreakStore } from '@/streak';
import { selectedWorldFor } from '@/child';
import { useContentPack } from '@/data';
import { ErrorState, LoadingState } from '@/components/state-views';
import { WorldMap } from '@/components/WorldMap';
import { Text } from '@/design-system/Text';
import { Screen } from '@/design-system/Screen';
import { useScrollToTopOnFocus } from '@/design-system/useScrollToTopOnFocus';
import { BrandMark } from '@/design-system/BrandMark';
import { findGame } from '@/game';
import { GameTopBar, RoundControl } from '@/game-ui/GameTopBar';
import { GlowCard } from '@/game-ui/GlowCard';
import { ResourceBar } from '@/game-ui/ResourceBar';
import { AdventurePath, type AdventureNode } from '@/game-ui/AdventurePath';
import { gameGlyph, skillColor } from '@/game-ui/meta';
import { useActiveChild } from '@/parents';
import {
  hasPlayedGame,
  isPlayableAccess,
  levelAccess,
  recommendedLevel,
  totalLevelCount,
  unlockedLevelCount,
  worldResources,
  type LevelAccess,
  type RecommendedLevel,
} from '@/progression';
import { useAdventureJournal } from '@/state/adventureHooks';
import { selectChildProgress, useProgressionStore } from '@/state/progressionStore';
import { selectPreferences, usePreferencesStore } from '@/state/preferencesStore';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';
import { radii } from '@/theme/radii';
import { spacing } from '@/theme/spacing';
import {
  buildLocationStates,
  buildWorldState,
  type LocationDevelopment,
  type LocationStage,
} from '@/world';

export default function WorldTab() {
  const scrollRef = useScrollToTopOnFocus();
  const router = useRouter();
  const contentPack = useContentPack();
  const { activeChildId, profile } = useActiveChild();
  // A gated node explains itself instead of navigating: the play route would refuse the level and
  // silently start a different one, so tapping "Unlock with a reward" must not look like it started
  // the level the child asked for.
  const [gateNotice, setGateNotice] = useState<string | null>(null);
  const preferences = usePreferencesStore(
    useShallow((state) => selectPreferences(state, activeChildId)),
  );
  const progress = useProgressionStore(
    useShallow((state) => selectChildProgress(state, activeChildId)),
  );
  const journal = useAdventureJournal();
  const reviewState = useReviewStore((state) => selectReviewState(state, activeChildId));
  const goal = useControlsStore((state) => selectControls(state, activeChildId).dailyGoal);
  const streak = useStreakStore(useShallow((state) => selectStreak(state, activeChildId)));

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
  const resources = worldResources(pack!, progress, world.id);
  const locations = buildLocationStates(pack!, progress);

  /**
   * Every game gets its own level and its own primary action. The node's situation comes from the
   * `levelAccess` value, never from matching the caption: a caption is wording, and branching on it
   * is how a reworded string silently turns a playable level into a locked one. `isPlayableAccess`
   * is the same predicate the play route uses to start a level, so a node cannot offer something
   * the route would refuse.
   */
  const nodes: AdventureNode[] = games.map((game) => {
    const recommendation = recommendedLevel(pack!, progress, game.id);
    const level = recommendation.level;
    const access: LevelAccess = level ? levelAccess(pack!, progress, level) : 'locked';
    const playable = isPlayableAccess(access);
    const levelNumber = level?.order ?? 1;
    const state: AdventureNode['state'] = recommendation.isComplete
      ? 'done'
      : playable
        ? 'current'
        : access === 'gated'
          ? 'open'
          : 'locked';
    return {
      id: game.id,
      label: game.name,
      glyph: gameGlyph(game.kind),
      caption: nodeCaption(recommendation, access, levelNumber, totalLevelCount(pack!, game.id)),
      state,
      tone: skillColor(game.skillIds),
    };
  });

  const accessibleGames = nodes.filter((node) => node.state === 'current').length;
  const gatedGames = nodes.filter((node) => node.state === 'open').length;

  return (
    <Screen>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <GameTopBar progress={completionFraction(pack!, progress)} onBack={() => router.back()} />
        <BrandMark tagline />
        <WorldGreeting
          message={greetingFor({
            nickname: profile?.nickname,
            hour: new Date().getHours(),
            totalStars: progress.totalStars,
            gamesPlayed: completed.length,
          })}
          mascot={mascot && pack ? { character: mascot, pack } : null}
        />
        <View style={styles.header}>
          <View style={styles.headings}>
            <Text variant="title" style={styles.worldName} testID="world-name">
              {world.name}
            </Text>
            <Text variant="caption" style={styles.worldMeta} testID="world-level-meta">
              {accessibleGames}/{games.length} games ready · {completed.length}/{games.length}{' '}
              explored
              {gatedGames > 0 ? ` · ${gatedGames} to unlock` : ''}
            </Text>
          </View>
          <RoundControl
            glyph="🧭"
            label="Discover adventures"
            onPress={() => router.push('/discover')}
            testID="world-menu"
          />
        </View>

        {/* A streak is saved per child, so with none selected the card would promise nothing. */}
        {activeChildId ? <StreakCard state={streak} goal={goal} /> : null}
        <ReviewCard
          count={dueCount(reviewState, pack!, new Date())}
          onPress={() => router.push('/review')}
        />

        <ResourceBar
          stars={resources.stars}
          points={resources.points}
          diamonds={resources.diamonds}
          gifts={resources.gifts}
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
            onPressNode={(id) => {
              const recommendation = recommendedLevel(pack!, progress, id);
              const level = recommendation.level;
              const access = level ? levelAccess(pack!, progress, level) : 'locked';
              if (access === 'gated') {
                const game = findGame(pack!, id);
                setGateNotice(
                  `${game?.name ?? 'That adventure'} level ${level?.order ?? 1} is a reward level. ` +
                    'A parent unlocks it from the parent area.',
                );
                return;
              }
              if (!isPlayableAccess(access)) {
                return;
              }
              setGateNotice(null);
              // Start the level this node advertises, not always the first one.
              if (level) {
                router.push(`/play/${id}?level=${level.order}`);
              } else {
                router.push(`/play/${id}`);
              }
            }}
          />
        </View>

        {gateNotice ? (
          <View style={styles.gateNotice} testID="world-gate-notice">
            <Text variant="caption" style={styles.gateNoticeText}>
              {gateNotice}
            </Text>
            <RoundControl
              glyph="✕"
              label="Dismiss"
              onPress={() => setGateNotice(null)}
              testID="world-gate-notice-dismiss"
            />
          </View>
        ) : null}

        <WorldMap worldName={world.name} state={worldState} />

        {/*
          The places are the world, not a legend: each one's growth is derived from the child's own
          persisted play, so it cannot claim a stage the child has not earned. A pack without authored
          locations gets a defined empty state rather than a blank area or a crash.
        */}
        <View style={styles.locations} testID="world-locations">
          <Text variant="label" style={styles.locationsHeading}>
            Your places
          </Text>
          {locations.length === 0 ? (
            <Text variant="caption" color="textMuted" style={styles.locationsEmpty}>
              Places arrive with the content pack.
            </Text>
          ) : (
            locations.map((place) => (
              <GlowCard
                key={place.location.id}
                tone={skillColor(
                  place.gameIds.flatMap(
                    (id) => pack!.games.find((g) => g.id === id)?.skillIds ?? [],
                  ),
                )}
                testID={`place-${place.location.id}`}
              >
                <View style={styles.placeRow}>
                  <Text variant="heading" style={styles.placeEmblem}>
                    {place.location.emblem ?? '🌱'}
                  </Text>
                  <View style={styles.placeInfo}>
                    <Text variant="label" style={styles.placeName}>
                      {place.location.name}
                    </Text>
                    {place.location.description ? (
                      <Text variant="caption" color="textMuted">
                        {place.location.description}
                      </Text>
                    ) : null}
                    <Text
                      variant="caption"
                      color="textMuted"
                      testID={`place-${place.location.id}-status`}
                    >
                      {placeCaption(place)}
                    </Text>
                  </View>
                  <View
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={styles.placeStageBox}
                    testID={`place-${place.location.id}-stage`}
                  >
                    <Text variant="label" style={STAGE_STYLE[place.stage]}>
                      {STAGE_GLYPH[place.stage]}
                    </Text>
                  </View>
                </View>
              </GlowCard>
            ))
          )}
        </View>

        {journal.length > 0 ? (
          <View style={styles.adventures} testID="world-adventures">
            <Text variant="label" style={styles.locationsHeading}>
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
                testID={`world-adventure-${entry.adventure.id}`}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

/**
 * How grown a place looks. Driven by completion only, never by a timer or a play count, so the
 * picture always matches what the child actually finished.
 */
const STAGE_GLYPH: Record<LocationStage, string> = {
  untouched: '🌰',
  sprouting: '🌱',
  growing: '🌿',
  flourishing: '🌳',
};

const STAGE_STYLE: Record<LocationStage, { color: string }> = {
  untouched: { color: hexToRgba(palette.gameSnow, 0.45) },
  sprouting: { color: palette.sproutMeadow },
  growing: { color: palette.gameGold },
  flourishing: { color: palette.gameBlueBright },
};

function placeCaption(place: LocationDevelopment): string {
  if (place.totalLevels === 0) {
    return 'No levels to explore here yet';
  }
  if (place.isComplete) {
    return `All ${place.totalLevels} levels explored`;
  }
  if (place.inProgressLevels > 0) {
    return `${place.playedLevels} of ${place.totalLevels} explored · ${place.inProgressLevels} in progress`;
  }
  return `${place.playedLevels} of ${place.totalLevels} explored`;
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

/**
 * The caption a node shows. Purely a rendering of the `LevelAccess` value: it is written *from* the
 * access and never read back, so rewording it cannot change which nodes are playable.
 */
function nodeCaption(
  recommendation: RecommendedLevel,
  access: LevelAccess,
  levelNumber: number,
  totalLevels: number,
): string {
  if (recommendation.isComplete) {
    return `All ${totalLevels} levels done`;
  }
  if (isPlayableAccess(access)) {
    return access === 'mastered'
      ? `Level ${levelNumber} · Play again`
      : access === 'in-progress'
        ? `Level ${levelNumber} · Keep going`
        : `Level ${levelNumber} · Play now`;
  }
  if (access === 'gated') {
    return `Level ${levelNumber} · Unlock with a reward`;
  }
  return `Level ${levelNumber} · Locked`;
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
  locations: { gap: spacing.sm },
  adventures: { gap: spacing.sm, marginTop: spacing.xs },
  gateNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameGold, 0.5),
    backgroundColor: hexToRgba(palette.gameDeep, 0.7),
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  locationsHeading: { color: hexToRgba(palette.gameSnow, 0.8) },
  gateNoticeText: { flex: 1, color: palette.gameSnow },
  locationsEmpty: { color: hexToRgba(palette.gameSnow, 0.66) },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  placeEmblem: { width: 40, textAlign: 'center' },
  placeInfo: { flex: 1, gap: spacing.xxs },
  placeName: { color: palette.gameSnow },
  placeStageBox: { width: 32, alignItems: 'center' },
});

/** Sprout's greeting; read aloud once per visit to the screen (and again only if the words change). */
function WorldGreeting({
  message,
  mascot,
}: {
  message: string;
  mascot: ComponentProps<typeof SproutGuide>['mascot'];
}) {
  useEffect(() => {
    narrate(message);
  }, [message]);
  return <SproutGuide message={message} mascot={mascot} testID="world-greeting" />;
}
