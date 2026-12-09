import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { PropsWithChildren } from 'react';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { MuseumScreen } from '@/components/MuseumScreen';
import type { ContentPack, RewardKind } from '@/data/model/content';
import { emptyProgression } from '@/progression';
import { useProgressionStore } from '@/state/progressionStore';

const mockUseContentPack = jest.fn();
const mockUseActiveChild = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
}));

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

jest.mock('@/parents', () => ({
  useActiveChild: () => mockUseActiveChild(),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function Wrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

function buildRewardPack(count: number): ContentPack {
  const rewards = Array.from({ length: count }, (_unused, index) => ({
    id: `reward-${index + 1}`,
    name: `Sprout ${index + 1}`,
    kind: 'badge' as RewardKind,
    value: 1,
  }));
  return {
    meta: { schemaVersion: 1, version: '0.0.0', packName: 'museum-pack', locale: 'en' },
    skills: [],
    worlds: [],
    games: [],
    levels: [],
    questions: [],
    rewards,
    characters: [],
    items: [],
    achievements: [],
    assets: [],
  };
}

describe('MuseumScreen', () => {
  beforeEach(() => {
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0' });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('mounts one bounded page of artifacts from a large collection and reports what remains', async () => {
    const pack = buildRewardPack(120);
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: pack,
      refetch: jest.fn(),
    });
    useProgressionStore.setState({
      isHydrated: true,
      progressByChild: {
        slot0: {
          ...emptyProgression(),
          collectedRewardIds: pack.rewards.map((reward) => reward.id),
        },
      },
    });

    await render(<MuseumScreen />, { wrapper: Wrapper });

    expect(screen.getByText('120 things gathered so far.')).toBeTruthy();
    expect(screen.getByText('Sprout 1')).toBeTruthy();
    expect(screen.getByText('Sprout 50')).toBeTruthy();
    expect(screen.queryByText('Sprout 51')).toBeNull();
    expect(screen.getByText('70 more in your collection.')).toBeTruthy();
    expect(screen.queryByText(/^Value /)).toBeNull();
  });

  it('shows the empty state for a child with nothing collected', async () => {
    const pack = buildRewardPack(3);
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: pack,
      refetch: jest.fn(),
    });
    useProgressionStore.setState({
      isHydrated: true,
      progressByChild: { slot0: emptyProgression() },
    });

    await render(<MuseumScreen />, { wrapper: Wrapper });

    expect(screen.getByText('Nothing here yet')).toBeTruthy();
  });
});
