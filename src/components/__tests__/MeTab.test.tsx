import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { emptyProgression } from '@/progression';
import { useProgressionStore } from '@/state/progressionStore';
import MeTab from '../../../app/(tabs)/me';

const mockUseActiveChild = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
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

function renderTab() {
  return render(<MeTab />, { wrapper: Wrapper });
}

describe('MeTab', () => {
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
    expect(screen.getByText('Loading…')).toBeTruthy();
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
