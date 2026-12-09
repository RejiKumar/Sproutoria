import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PropsWithChildren } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import ParentRoute from '../../../app/parent';
import { applySessionOutcome } from '@/progression/rules';
import { emptyProgression, type ProgressionState } from '@/progression/types';
import { buildPack } from '@/progression/__tests__/fixtures';
import type { ContentPack } from '@/data/model/content';

const mockProfiles: { infants: unknown[] } = { infants: [] };
const mockStore: { state: Record<string, unknown> } = { state: {} };
const mockUseContentPack = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

jest.mock('@/parents', () => ({
  AGE_BANDS: ['early', 'late'],
  AVATAR_IDS: ['sprout-flower'],
  canAddChild: (count: number) => count < 3,
  childProfilesQueryKey: (uid: string | null) => ['child-profiles', uid ?? 'anonymous'],
  useParentUid: () => 'uid-test',
  useOffline: () => false,
  useActiveChild: () => ({ activeChildId: null, setActiveChild: jest.fn() }),
  useChildProfiles: () => ({ data: mockProfiles.infants, isLoading: false }),
  useCreateChild: () => ({ mutateAsync: jest.fn(), isPending: false }),
  useDeleteChild: () => ({ mutateAsync: jest.fn(), isPending: false }),
  validateChildProfile: () => ({ ok: true, input: {} }),
}));

jest.mock('@/state/progressionStore', () => {
  // `jest.mock` factories are hoisted above the imports, so React and the rules are required
  // lazily here rather than captured from the module scope.
  const react = jest.requireActual<typeof import('react')>('react');
  const types = jest.requireActual<typeof import('@/progression/types')>('@/progression/types');
  const rules = jest.requireActual<typeof import('@/progression/rules')>('@/progression/rules');

  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const getSnapshot = () => mockStore.state;

  const recordUnlock = (levelId: string, childId: string) => {
    const progressByChild = (mockStore.state.progressByChild ?? {}) as Record<
      string,
      ProgressionState
    >;
    const current = progressByChild[childId] ?? types.emptyProgression();
    const next = rules.markRewardUnlock(current, levelId);
    if (next === current) {
      return;
    }
    mockStore.state = {
      ...mockStore.state,
      progressByChild: { ...progressByChild, [childId]: next },
    };
    listeners.forEach((listener) => listener());
  };

  return {
    useProgressionStore: (selector: (state: Record<string, unknown>) => unknown) => {
      const state = react.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
      return selector({ ...state, recordUnlock });
    },
  };
});

jest.mock('@/auth', () => ({
  useAuth: () => ({ email: 'parent@test.com', isSignedIn: true, status: 'signed-in' }),
  useAuthActions: () => ({ signOut: jest.fn() }),
}));

jest.mock('@/auth/hooks', () => ({
  useAuth: () => ({ email: 'parent@test.com', isSignedIn: true, status: 'signed-in' }),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

const pack = buildPack();

/** The fixture only has two levels; reward levels start past the free range of ten. */
const packWithRewardLevels: ContentPack = {
  ...pack,
  levels: Array.from({ length: 12 }, (_unused, index) => ({
    id: `level-monster-count-${index + 1}`,
    gameId: 'game-count',
    order: index + 1,
    questionIds: [],
  })),
};

/** Reads the mocked store's unlocks without leaning on its untyped `state` bag. */
function unlocks(): string[] {
  const progressByChild = (mockStore.state.progressByChild ?? {}) as Record<
    string,
    ProgressionState
  >;
  return progressByChild.slot0?.rewardedUnlocks ?? [];
}

function SafeAreaWrapper({ children }: PropsWithChildren) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>
    </QueryClientProvider>
  );
}

describe('ParentRoute', () => {
  beforeEach(() => {
    mockUseContentPack.mockReturnValue({ data: pack, isLoading: false });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders a child learning dashboard from live progression state', async () => {
    mockProfiles.infants = [
      { childId: 'slot0', nickname: 'Mia', avatarId: 'sprout-flower', ageBand: 'early' },
    ];
    mockStore.state = {
      progressByChild: {
        slot0: applySessionOutcome(
          emptyProgression(),
          {
            gameId: 'game-count',
            levelId: 'count-level-1',
            levelOrder: 1,
            score: 300,
            accuracy: 1,
            correct: 3,
            total: 3,
            rewardedIds: ['reward-a'],
            sessionId: 'session-test',
            completedAt: Date.UTC(2026, 8, 24, 9),
          },
          pack,
        ),
      },
    };

    await render(<ParentRoute />, { wrapper: SafeAreaWrapper });

    expect(screen.getByText('Parent area')).toBeTruthy();
    expect(screen.getByText('Learning dashboard')).toBeTruthy();
    // One in the child list, one in the dashboard, one in the reward-levels section.
    expect(screen.getAllByText('Mia').length).toBe(3);
    expect(screen.getByText('1 sessions · 1 plays')).toBeTruthy();
    expect(screen.getAllByText('Trends').length).toBeGreaterThan(0);
  });

  it('lets a parent unlock a reward level, and records it once', async () => {
    mockUseContentPack.mockReturnValue({ data: packWithRewardLevels, isLoading: false });
    mockProfiles.infants = [
      {
        childId: 'slot0',
        nickname: 'Mia',
        avatarId: 'sprout-flower',
        ageBand: 'early',
        createdAt: 1,
        updatedAt: 1,
      },
    ];
    mockStore.state = { progressByChild: {} };

    await render(<ParentRoute />, { wrapper: SafeAreaWrapper });

    // A reward gate is about the level's own reward, so level 11 is offered even before level 10 has
    // been played. Opening it does not make it playable — the child still has to reach it.
    const unlock = screen.getAllByLabelText('Unlock Counting level 11 for Mia');
    expect(unlock.length).toBe(1);
    fireEvent.press(unlock[0]);

    // Recorded once, and the row becomes a read-only record rather than another button.
    await waitFor(() => expect(unlocks()).toEqual(['level-monster-count-11']));
    await waitFor(() =>
      expect(screen.queryByLabelText('Unlock Counting level 11 for Mia')).toBeNull(),
    );
    expect(screen.getByText('Counting level 11')).toBeTruthy();
    expect(screen.getAllByText('unlocked').length).toBe(1);
    // The next level waits on its own reward, so one approval never opens a whole game.
    expect(screen.getAllByLabelText('Unlock Counting level 12 for Mia').length).toBe(1);
  });

  it('says so when a pack has no reward levels to offer', async () => {
    const freeOnly = { ...packWithRewardLevels, levels: packWithRewardLevels.levels.slice(0, 10) };
    mockUseContentPack.mockReturnValue({ data: freeOnly, isLoading: false });
    mockProfiles.infants = [
      {
        childId: 'slot0',
        nickname: 'Mia',
        avatarId: 'sprout-flower',
        ageBand: 'early',
        createdAt: 1,
        updatedAt: 1,
      },
    ];
    mockStore.state = { progressByChild: {} };

    await render(<ParentRoute />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('No reward levels are waiting yet.')).toBeTruthy();
  });

  it('shows a no-children empty state in both the list and the dashboard', async () => {
    mockProfiles.infants = [];
    mockStore.state = { progressByChild: {} };

    await render(<ParentRoute />, { wrapper: SafeAreaWrapper });

    expect(screen.getAllByText('No child profiles yet.').length).toBe(2);
    expect(screen.getByText('Add a child profile')).toBeTruthy();
  });
});
