import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PropsWithChildren } from 'react';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import ParentRoute from '../../../app/parent';
import { applySessionOutcome } from '@/progression/rules';
import { emptyProgression } from '@/progression/types';
import { buildPack } from '@/progression/__tests__/fixtures';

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

jest.mock('@/state/progressionStore', () => ({
  useProgressionStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector(mockStore.state),
}));

jest.mock('@/auth', () => ({
  useAuth: () => ({ email: 'parent@test.com', isSignedIn: true, status: 'signed-in' }),
  useAuthActions: () => ({ signOut: jest.fn() }),
}));

jest.mock('@/auth/hooks', () => ({
  useAuth: () => ({ email: 'parent@test.com', isSignedIn: true, status: 'signed-in' }),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

const pack = buildPack();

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
    expect(screen.getAllByText('Mia').length).toBe(2);
    expect(screen.getByText('1 sessions · 1 plays')).toBeTruthy();
    expect(screen.getAllByText('Trends').length).toBeGreaterThan(0);
  });

  it('shows a no-children empty state in both the list and the dashboard', async () => {
    mockProfiles.infants = [];
    mockStore.state = { progressByChild: {} };

    await render(<ParentRoute />, { wrapper: SafeAreaWrapper });

    expect(screen.getAllByText('No child profiles yet.').length).toBe(2);
    expect(screen.getByText('Add a child profile')).toBeTruthy();
  });
});
