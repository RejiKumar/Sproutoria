import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { PixelRatio } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import WorldTab from '../../../app/(tabs)/world';
import DiscoverTab from '../../../app/(tabs)/discover';
import MeTab from '../../../app/(tabs)/me';
import { emptyPreferences, selectedWorldFor } from '@/child';
import { AdventureScreen } from '@/components/AdventureScreen';
import { initialAdventureState } from '@/adventure/runner';
import bundled from '@/data/bundled/content-pack.json';
import type { ContentPack } from '@/data/model/content';
import { AdventurePath, type AdventureNode } from '@/game-ui/AdventurePath';
import { emptyProgression } from '@/progression';
import { ReduceMotionContext } from '@/motion/reduce-motion';
import { useBillingStore } from '@/billing/store';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useProgressionStore } from '@/state/progressionStore';

const mockUseContentPack = jest.fn();
const mockUseActiveChild = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useFocusEffect: jest.fn(),
}));

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

jest.mock('@/parents', () => ({
  useActiveChild: () => mockUseActiveChild(),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
});

function Wrapper({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={client}>
      <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>
    </QueryClientProvider>
  );
}

function expectUntruncated(text: string) {
  const nodes = screen.getAllByText(text);
  expect(nodes.length).toBeGreaterThan(0);
  for (const node of nodes) {
    expect(node.props.numberOfLines).toBeUndefined();
  }
}

function readyPack() {
  mockUseContentPack.mockReturnValue({
    isPending: false,
    isError: false,
    error: null,
    data: bundled,
    refetch: jest.fn(),
  });
  mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0', profile: null });
  useProgressionStore.setState({
    isHydrated: true,
    progressByChild: { slot0: emptyProgression() },
  });
  usePreferencesStore.setState({ preferencesByChild: {} });
}

describe('text scaling on the child shell', () => {
  beforeEach(() => {
    readyPack();
    useBillingStore.setState({ owned: [], catalog: [], status: 'loading' });
    jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(2);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('renders every name in full on WORLD at the largest supported step', async () => {
    await render(<WorldTab />, { wrapper: Wrapper });
    for (const game of bundled.games) {
      expectUntruncated(game.name);
    }
    for (const location of bundled.locations ?? []) {
      expectUntruncated(location.name);
    }
    const world = selectedWorldFor(bundled, emptyPreferences());
    const items = bundled.items.filter((item) => item.worldId === world?.id);
    for (const item of items) {
      expectUntruncated(item.name);
    }
    expect(screen.getByTestId('world-name')).toBeTruthy();
  });

  it('renders every game name in full on DISCOVER at the largest supported step', async () => {
    await render(<DiscoverTab />, { wrapper: Wrapper });
    for (const game of bundled.games) {
      expectUntruncated(game.name);
    }
    expect(screen.getAllByTestId('recommendation-note').length).toBeGreaterThan(0);
  });

  it('renders every game name in full on ME at the largest supported step', async () => {
    await render(<MeTab />, { wrapper: Wrapper });
    for (const game of bundled.games) {
      expectUntruncated(game.name);
    }
    expect(screen.getByText('Achievements')).toBeTruthy();
    expect(screen.getByText('Skills')).toBeTruthy();
  });

  it('caps decorative world glyphs so fixed tiles do not grow with font scale', async () => {
    await render(<WorldTab />, { wrapper: Wrapper });
    const world = selectedWorldFor(bundled, emptyPreferences());
    const firstItem = bundled.items.find((item) => item.worldId === world?.id);
    expect(firstItem).toBeTruthy();
    const tileGlyph = screen.getByTestId(`world-tile-${firstItem!.id}-glyph`);
    expect(tileGlyph.props.maxFontSizeMultiplier).toBe(1.3);
    const zoneGlyph = screen.getByTestId(`world-zone-${firstItem!.zone ?? 'default'}-glyph`);
    expect(zoneGlyph.props.maxFontSizeMultiplier).toBe(1.3);
  });
});

describe('world states carry text and glyph, not just colour', () => {
  beforeEach(() => {
    readyPack();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('marks a locked node with the lock glyph, an explicit label, and a disabled state', async () => {
    const nodes: AdventureNode[] = [
      { id: 'g-trail', label: 'Silent Trail', glyph: '🦇', state: 'locked', tone: '#8a93b2' },
      {
        id: 'g-garden',
        label: 'Sunny Garden',
        glyph: '🌻',
        state: 'current',
        tone: '#e0a458',
        caption: 'Level 1 · Play now',
      },
      { id: 'g-tower', label: 'Rainbow Tower', glyph: '🌈', state: 'done', tone: '#72c7a3' },
    ];
    await render(<AdventurePath nodes={nodes} onPressNode={jest.fn()} />, { wrapper: Wrapper });

    const lockedBadge = screen.getByTestId('adventure-badge-g-trail');
    expect(lockedBadge.props.accessibilityLabel).toBe('Silent Trail (locked)');
    expect(lockedBadge.props.accessibilityState).toEqual({ disabled: true });
    expect(screen.getByText('🔒')).toBeTruthy();
    expect(screen.getByTestId('adventure-done-g-tower')).toBeTruthy();
  });

  it('explains a gated world node in words instead of relying on colour', async () => {
    useProgressionStore.setState({
      isHydrated: true,
      progressByChild: {
        slot0: {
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
        },
      },
    });

    await render(<WorldTab />, { wrapper: Wrapper });

    expect(screen.getByText('Level 11 · Unlock with a reward')).toBeTruthy();
    expect(screen.getByTestId('adventure-badge-game-monster-count')).toBeEnabled();
  });
});

describe('reduced motion keeps the surfaces whole', () => {
  beforeEach(() => {
    readyPack();
    useBillingStore.setState({ owned: [], catalog: [], status: 'loading' });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders WORLD with every node and name under reduceMotion', async () => {
    await render(
      <ReduceMotionContext.Provider value={true}>
        <WorldTab />
      </ReduceMotionContext.Provider>,
      { wrapper: Wrapper },
    );
    for (const game of bundled.games) {
      expect(screen.getByText(game.name)).toBeTruthy();
      expect(screen.getByTestId(`adventure-node-${game.id}`)).toBeTruthy();
    }
    expect(screen.getByTestId('world-name')).toBeTruthy();
  });

  it('renders the adventure not-started screen under reduceMotion', async () => {
    const adventure = bundled.adventures?.[0];
    expect(adventure).toBeTruthy();
    await render(
      <ReduceMotionContext.Provider value={true}>
        <AdventureScreen
          pack={bundled as unknown as ContentPack}
          adventure={adventure!}
          run={initialAdventureState(adventure!)}
          onBack={jest.fn()}
          dispatch={jest.fn()}
          onStageComplete={jest.fn()}
          onAdventureComplete={jest.fn()}
        />
      </ReduceMotionContext.Provider>,
      { wrapper: Wrapper },
    );
    expect(screen.getByText(adventure!.title)).toBeTruthy();
    expect(screen.getByText('Begin adventure')).toBeTruthy();
  });
});

describe('large packs stay bounded on the world', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('mounts exactly one node per game for a pack with many games', async () => {
    const largePack: ContentPack = {
      meta: { schemaVersion: 1, version: '0.0.0', packName: 'large-world', locale: 'en' },
      skills: [],
      worlds: [{ id: 'world-large', name: 'Big Isle' }],
      games: Array.from({ length: 40 }, (_unused, index) => ({
        id: `game-${index + 1}`,
        kind: 'monster-count',
        name: `Adventure ${index + 1}`,
        skillIds: [],
      })),
      levels: Array.from({ length: 40 }, (_unused, gameIndex) =>
        Array.from({ length: 2 }, (_inner, levelIndex) => ({
          id: `level-${gameIndex + 1}-${levelIndex + 1}`,
          gameId: `game-${gameIndex + 1}`,
          order: levelIndex + 1,
          questionIds: [],
          rewardIds: [],
        })),
      ).flat(),
      questions: [],
      rewards: [],
      characters: [],
      items: [],
      achievements: [],
      assets: [],
    };
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: largePack,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0', profile: null });
    useProgressionStore.setState({
      isHydrated: true,
      progressByChild: { slot0: emptyProgression() },
    });
    usePreferencesStore.setState({ preferencesByChild: {} });

    await render(<WorldTab />, { wrapper: Wrapper });

    for (const game of largePack.games) {
      expect(screen.getByTestId(`adventure-node-${game.id}`)).toBeTruthy();
    }
    expect(screen.getAllByTestId('adventure-node-game-1')).toHaveLength(1);
    expect(screen.getByTestId('world-level-meta')).toHaveTextContent(/40\/40 games ready/);
    expectUntruncated('Adventure 40');
  });
});
