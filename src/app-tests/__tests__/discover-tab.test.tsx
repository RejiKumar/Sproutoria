import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import DiscoverTab from '../../../app/(tabs)/discover';
import { useBillingStore } from '@/billing/store';

const mockUseContentPack = jest.fn();
const mockUseActiveChild = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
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

const pack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'p', locale: 'en' },
  skills: [],
  worlds: [],
  games: [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] }],
  levels: [{ id: 'level-1', gameId: 'game-1', order: 1, questionIds: [], rewardIds: [] }],
  questions: [],
  rewards: [],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
};

describe('DiscoverTab', () => {
  beforeEach(() => {
    useBillingStore.setState({ owned: [], catalog: [], status: 'loading' });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders a game card with an initial recommendation note', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: pack,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0', profile: null });
    await render(<DiscoverTab />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Counting')).toBeTruthy();
    expect(screen.getByText('Levels 1 of 1')).toBeTruthy();
    expect(screen.getByTestId('recommendation-note')).toBeTruthy();
    expect(screen.getByText('Start at level 1.')).toBeTruthy();
  });

  it('shows an empty state when the pack has no games', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: { ...pack, games: [] },
      refetch: jest.fn(),
    });
    await render(<DiscoverTab />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Adventures arrive in a later stage')).toBeTruthy();
  });

  it('badges a premium game that is not owned', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: {
        ...pack,
        games: [
          { id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [], premium: true },
        ],
      },
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0', profile: null });
    await render(<DiscoverTab />, { wrapper: SafeAreaWrapper });
    expect(screen.getByTestId('premium-badge')).toBeTruthy();
    expect(screen.getByText('For parents')).toBeTruthy();
  });
});
