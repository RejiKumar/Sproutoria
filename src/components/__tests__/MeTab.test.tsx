import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import bundled from '@/data/bundled/content-pack.json';
import { emptyProgression } from '@/progression';
import { useProgressionStore } from '@/state/progressionStore';
import MeTab from '../../../app/(tabs)/me';

const mockUseActiveChild = jest.fn();
const mockUseContentPack = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useFocusEffect: jest.fn(),
}));

jest.mock('@/parents', () => ({
  useActiveChild: () => mockUseActiveChild(),
}));

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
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

function renderTab() {
  return render(<MeTab />, { wrapper: Wrapper });
}

describe('MeTab', () => {
  beforeEach(() => {
    // The bundled pack, so the surface has games, skills, and achievements to render.
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: bundled,
      refetch: jest.fn(),
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
    useProgressionStore.setState({
      isHydrated: false,
      progressByChild: { slot0: emptyProgression() },
    });
  });

  it('shows a loading state until persisted progress hydrates', async () => {
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0' });
    useProgressionStore.setState({
      isHydrated: false,
      progressByChild: { slot0: emptyProgression() },
    });
    await renderTab();
    expect(screen.getByTestId('loading-state')).toBeTruthy();
  });

  it('shows an error state with a retry when the pack fails', async () => {
    const refetch = jest.fn();
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0' });
    useProgressionStore.setState({
      isHydrated: true,
      progressByChild: { slot0: emptyProgression() },
    });
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('pack unreadable'),
      data: undefined,
      refetch,
    });
    await renderTab();
    expect(screen.getByTestId('error-state')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalled();
  });

  it('shows an empty state when no child profile is selected', async () => {
    mockUseActiveChild.mockReturnValue({ activeChildId: null, profile: null });
    useProgressionStore.setState({ isHydrated: true, progressByChild: {} });
    await renderTab();
    expect(screen.getByTestId('empty-state')).toBeTruthy();
    expect(screen.getByText(/No sprout yet/)).toBeTruthy();
  });

  it('renders zero totals and structure before the first play', async () => {
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0' });
    useProgressionStore.setState({
      isHydrated: true,
      progressByChild: { slot0: emptyProgression() },
    });
    await renderTab();
    expect(screen.getByText('0 XP · 0 stars')).toBeTruthy();
    expect(screen.getByText(/Play your first game/)).toBeTruthy();
    expect(screen.getByText('Achievements')).toBeTruthy();
    expect(screen.getByText('Bright Start — locked')).toBeTruthy();
  });

  it('shows earned achievements and per-game stars after play', async () => {
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0' });
    useProgressionStore.setState({
      isHydrated: true,
      progressByChild: {
        slot0: {
          ...emptyProgression(),
          totalXp: 330,
          totalStars: 3,
          games: {
            'game-monster-count': {
              plays: 1,
              xpEarned: 330,
              starsEarned: 3,
              levels: {
                'level-monster-count-1': {
                  plays: 1,
                  bestScore: 300,
                  bestAccuracy: 1,
                  bestStars: 3,
                  lastCompletedAt: 1,
                },
              },
              lastPlayedAt: 1,
            },
          },
          collectedRewardIds: ['reward-counting-badge'],
          achievedKeys: ['first-play', 'first-reward', 'star-perfect'],
          skills: { 'skill-numeracy': { plays: 1, correct: 3, total: 3 } },
          updatedAt: 1,
        },
      },
    });
    await renderTab();
    expect(screen.getByText('330 XP · 3 stars')).toBeTruthy();
    expect(screen.getByText(/3 of 3 stars/)).toBeTruthy();
    expect(screen.getByText('Bright Start')).toBeTruthy();
  });
});
