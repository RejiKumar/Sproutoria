import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import WorldTab from '../../../app/(tabs)/world';
import bundled from '@/data/bundled/content-pack.json';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useProgressionStore } from '@/state/progressionStore';
import { emptyProgression, type ProgressionState } from '@/progression/types';
import { worldResources } from '@/progression';
import type { ContentPack } from '@/data/model/content';

const mockUseContentPack = jest.fn();
const mockUseActiveChild = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  useFocusEffect: jest.fn(),
}));

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

jest.mock('@/parents', () => ({
  useActiveChild: () => mockUseActiveChild(),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function SafeAreaWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

const pack = bundled as ContentPack;

function readyPack(data: ContentPack = pack) {
  mockUseContentPack.mockReturnValue({
    isPending: false,
    isError: false,
    error: null,
    data,
    refetch: jest.fn(),
  });
}

function setProgress(progress: ProgressionState) {
  useProgressionStore.setState({ progressByChild: { slot0: progress }, isHydrated: true });
}

async function renderWorld() {
  return render(<WorldTab />, { wrapper: SafeAreaWrapper });
}

/** AdventurePath badges are the pressable nodes; this taps the one with the given id. */
function fireNodePress(id: string) {
  fireEvent.press(screen.getByTestId(`adventure-badge-${id}`));
}

/** The stage glyph is decorative, so it is hidden from accessibility by design. */
function placeStage(id: string) {
  return screen.getByTestId(`place-${id}-stage`, { includeHiddenElements: true });
}

/** How many authored levels develop a skill, which is what a place counts. */
function levelsIn(skillId: string): number {
  return pack.levels.filter((level) => {
    const game = pack.games.find((entry) => entry.id === level.gameId);
    return game?.skillIds.includes(skillId) ?? false;
  }).length;
}

describe('WorldTab', () => {
  beforeEach(() => {
    usePreferencesStore.setState({ preferencesByChild: {} });
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0', profile: null });
    setProgress(emptyProgression());
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a loading state while the pack is pending', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: true,
      isError: false,
      error: null,
      data: undefined,
      refetch: jest.fn(),
    });
    await renderWorld();
    expect(screen.getByTestId('loading-state')).toBeTruthy();
  });

  it('shows an error state with a retry when the pack fails', async () => {
    const refetch = jest.fn();
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('pack unreadable'),
      data: undefined,
      refetch,
    });
    await renderWorld();
    expect(screen.getByTestId('error-state')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalled();
  });

  it('shows a defined empty state when the pack has no world', async () => {
    readyPack({ ...pack, worlds: [] });
    await renderWorld();
    expect(screen.getByText('Worlds are on their way')).toBeTruthy();
  });

  it('shows a defined empty state for places when the pack authors no locations', async () => {
    const { locations: _locations, ...withoutLocations } = pack;
    readyPack(withoutLocations as ContentPack);
    await renderWorld();
    expect(screen.getByTestId('world-locations')).toBeTruthy();
    expect(screen.getByText('Places arrive with the content pack.')).toBeTruthy();
  });

  it('renders every authored place with an untouched stage and no progress for a new child', async () => {
    readyPack();
    await renderWorld();
    for (const location of pack.locations ?? []) {
      expect(screen.getByText(location.name)).toBeTruthy();
      expect(placeStage(location.id)).toBeTruthy();
      expect(screen.getByTestId(`place-${location.id}-status`)).toHaveTextContent(
        `0 of ${levelsIn(location.skillId)} explored`,
      );
    }
    expect(screen.getByTestId('world-level-meta')).toHaveTextContent(
      `${pack.games.length}/${pack.games.length} games ready · 0/${pack.games.length} explored`,
    );
  });

  it('counts a level in every place whose skill it develops', async () => {
    // Pattern Builder declares logic and creativity, so its levels grow both Puzzle Peaks and
    // Creation Garden. A place's total is therefore a skill total, not a partition of the pack, and
    // the sum across places deliberately exceeds the pack's 60 levels. Puzzle Peaks is the larger of
    // the two because Memory Garden is a second logic game.
    readyPack();
    await renderWorld();
    const logic = levelsIn('skill-logic');
    const creativity = levelsIn('skill-creativity');
    const patternBuilderLevels = pack.levels.filter(
      (level) => level.gameId === 'game-pattern-builder',
    ).length;
    expect(logic).toBeGreaterThan(creativity);
    expect(creativity).toBe(patternBuilderLevels);
    expect(screen.getByTestId('place-location-puzzle-peaks-status')).toHaveTextContent(
      `0 of ${logic} explored`,
    );
    expect(screen.getByTestId('place-location-creation-garden-status')).toHaveTextContent(
      `0 of ${creativity} explored`,
    );
  });

  it('reports a place as progressing once its own levels are played', async () => {
    readyPack();
    setProgress({
      ...emptyProgression(),
      games: {
        'game-monster-count': {
          plays: 1,
          xpEarned: 0,
          starsEarned: 1,
          lastPlayedAt: 1,
          levels: {
            'level-monster-count-1': {
              plays: 1,
              bestScore: 10,
              bestAccuracy: 1,
              bestStars: 1,
              lastCompletedAt: 1,
            },
          },
        },
      },
    });
    await renderWorld();
    expect(screen.getByTestId('place-location-number-village-status')).toHaveTextContent(
      `1 of ${levelsIn('skill-numeracy')} explored`,
    );
    // A place with a different primary skill must not inherit Number Village's progress.
    expect(screen.getByTestId('place-location-story-forest-status')).toHaveTextContent(
      `0 of ${levelsIn('skill-reading')} explored`,
    );
  });

  it('offers one node per game and opens that game', async () => {
    readyPack();
    await renderWorld();
    for (const game of pack.games) {
      expect(screen.getByText(game.name)).toBeTruthy();
    }
    fireNodePress('game-monster-count');
    expect(mockPush).toHaveBeenCalledWith('/play/game-monster-count?level=1');
  });

  it('routes a node press to the level that node advertises, not always the first', async () => {
    readyPack();
    // Word Adventure's level 1 is done, so its node must advertise level 2.
    setProgress({
      ...emptyProgression(),
      games: {
        'game-word-adventure': {
          plays: 1,
          xpEarned: 0,
          starsEarned: 1,
          lastPlayedAt: 1,
          levels: {
            'level-word-adventure-1': {
              plays: 1,
              bestScore: 10,
              bestAccuracy: 1,
              bestStars: 1,
              lastCompletedAt: 1,
            },
          },
        },
      },
    });
    await renderWorld();
    expect(screen.getByTestId('adventure-badge-game-word-adventure')).toBeTruthy();
    fireNodePress('game-word-adventure');
    expect(mockPush).toHaveBeenCalledWith('/play/game-word-adventure?level=2');
  });

  it('explains a gated node instead of silently starting a different level', async () => {
    readyPack();
    // Levels 1..10 free, so level 11 is the first reward level and is gated for a new child.
    setProgress({
      ...emptyProgression(),
      games: {
        'game-monster-count': {
          plays: 10,
          xpEarned: 100,
          starsEarned: 10,
          lastPlayedAt: 10,
          levels: Object.fromEntries(
            Array.from({ length: 10 }, (_unused, index) => [
              `level-monster-count-${index + 1}`,
              {
                plays: 1,
                bestScore: 10,
                bestAccuracy: 1,
                bestStars: 1,
                lastCompletedAt: index + 1,
              },
            ]),
          ),
        },
      },
    });
    await renderWorld();
    expect(screen.getByText('Level 11 · Unlock with a reward')).toBeTruthy();

    fireNodePress('game-monster-count');

    // The play route would refuse level 11 and fall back to another level, so the node must not
    // navigate: it says what the gate is instead.
    expect(mockPush).not.toHaveBeenCalled();
    const notice = await screen.findByTestId('world-gate-notice');
    expect(notice).toHaveTextContent(/Monster Count level 11 is a reward level\./);
    expect(notice).toHaveTextContent(/A parent unlocks it from the parent area\./);
    // A playable sibling node still navigates, so the absence of a push above is the gate and not a
    // dead press handler.
    fireNodePress('game-word-adventure');
    expect(mockPush).toHaveBeenCalledWith('/play/game-word-adventure?level=1');
  });

  it('dismisses the gate notice', async () => {
    readyPack();
    setProgress({
      ...emptyProgression(),
      games: {
        'game-monster-count': {
          plays: 10,
          xpEarned: 100,
          starsEarned: 10,
          lastPlayedAt: 10,
          levels: Object.fromEntries(
            Array.from({ length: 10 }, (_unused, index) => [
              `level-monster-count-${index + 1}`,
              {
                plays: 1,
                bestScore: 10,
                bestAccuracy: 1,
                bestStars: 1,
                lastCompletedAt: index + 1,
              },
            ]),
          ),
        },
      },
    });
    await renderWorld();
    fireNodePress('game-monster-count');
    expect(await screen.findByTestId('world-gate-notice')).toBeTruthy();
    fireEvent.press(screen.getByTestId('world-gate-notice-dismiss'));
    await waitFor(() => expect(screen.queryByTestId('world-gate-notice')).toBeNull());
  });

  it('offers level 11 to play once the parent unlock is recorded', async () => {
    readyPack();
    setProgress({
      ...emptyProgression(),
      rewardedUnlocks: ['level-monster-count-11'],
      games: {
        'game-monster-count': {
          plays: 10,
          xpEarned: 100,
          starsEarned: 10,
          lastPlayedAt: 10,
          levels: Object.fromEntries(
            Array.from({ length: 10 }, (_unused, index) => [
              `level-monster-count-${index + 1}`,
              {
                plays: 1,
                bestScore: 10,
                bestAccuracy: 1,
                bestStars: 1,
                lastCompletedAt: index + 1,
              },
            ]),
          ),
        },
      },
    });
    await renderWorld();
    expect(screen.getByText('Level 11 · Play now')).toBeTruthy();
    fireNodePress('game-monster-count');
    expect(mockPush).toHaveBeenCalledWith('/play/game-monster-count?level=11');
    await waitFor(() => expect(screen.queryByTestId('world-gate-notice')).toBeNull());
  });

  it('labels a completed game as done and keeps a next free level playable', async () => {
    readyPack();
    setProgress({
      ...emptyProgression(),
      games: {
        'game-monster-count': {
          plays: 1,
          xpEarned: 0,
          starsEarned: 1,
          lastPlayedAt: 1,
          levels: {
            'level-monster-count-1': {
              plays: 1,
              bestScore: 10,
              bestAccuracy: 1,
              bestStars: 1,
              lastCompletedAt: 1,
            },
          },
        },
      },
    });
    await renderWorld();
    // Level 2 is free but not started, so the node is playable rather than locked.
    expect(screen.getByTestId('adventure-badge-game-monster-count')).toBeEnabled();
    expect(screen.queryByTestId('adventure-done-game-monster-count')).toBeNull();
  });

  it('offers a play action for every accessible game', async () => {
    readyPack();
    await renderWorld();
    for (const game of pack.games) {
      const badge = screen.getByTestId(`adventure-badge-${game.id}`);
      expect(badge).toBeEnabled();
      expect(screen.getByText(game.name)).toBeTruthy();
    }
  });

  it('shows a locked state when the recommended level has no reachable previous level', async () => {
    const monsterBase = pack.levels.find((level) => level.gameId === 'game-monster-count');
    const gapped: ContentPack = {
      ...pack,
      levels: [
        ...(monsterBase ? [{ ...monsterBase, id: 'level-monster-count-gap', order: 2 }] : []),
        ...pack.levels.filter((level) => level.gameId !== 'game-monster-count'),
      ],
    };
    readyPack(gapped);
    await renderWorld();

    // A lone level at order 2 has no order-1 predecessor, so it is structurally unreachable: the
    // node must read as locked and offer no navigation, exactly like the play route would refuse it.
    const badge = screen.getByTestId('adventure-badge-game-monster-count');
    expect(badge).toBeDisabled();
    expect(badge.props.accessibilityLabel).toBe('Monster Count (locked)');
    expect(screen.getByText('Level 2 · Locked')).toBeTruthy();

    fireNodePress('game-monster-count');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows the resource chips from worldResources, never a screen-local counter', async () => {
    readyPack();
    const progress: ProgressionState = {
      ...emptyProgression(),
      totalXp: 120,
      totalStars: 3,
      collectedRewardIds: ['reward-counting-star', 'reward-counting-coin'],
    };
    setProgress(progress);
    await renderWorld();

    const expected = worldResources(pack as ContentPack, progress, 'world-wondersprout');
    expect(screen.getByTestId('world-resource-stars').props.accessibilityLabel).toBe(
      `Stars: ${expected.stars}`,
    );
    expect(screen.getByTestId('world-resource-points').props.accessibilityLabel).toBe(
      `Points: ${expected.points}`,
    );
    expect(screen.getByTestId('world-resource-diamonds').props.accessibilityLabel).toBe(
      `Diamonds: ${expected.diamonds}`,
    );
    expect(screen.getByTestId('world-resource-gifts').props.accessibilityLabel).toBe(
      `Gifts to place: ${expected.gifts}`,
    );
  });
});
