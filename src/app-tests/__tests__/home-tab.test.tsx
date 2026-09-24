import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PropsWithChildren } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import HomeTab from '../../../app/(tabs)/index';

const mockUseChildProfiles = jest.fn();
const mockUseActiveChild = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/parents', () => ({
  useChildProfiles: () => mockUseChildProfiles(),
  useActiveChild: () => mockUseActiveChild(),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
});

function SafeAreaWrapper({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={client}>
      <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>
    </QueryClientProvider>
  );
}

const profile = {
  childId: 'slot0',
  nickname: 'Mia',
  avatarId: 'sprout-flower',
  ageBand: 'early',
  createdAt: 0,
  updatedAt: 0,
};

describe('HomeTab', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a loading state while child profiles are pending', async () => {
    mockUseChildProfiles.mockReturnValue({ isLoading: true, isError: false, refetch: jest.fn() });
    mockUseActiveChild.mockReturnValue({ activeChildId: null, profile: null });
    await render(<HomeTab />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Loading…')).toBeTruthy();
  });

  it('shows an error state with retry when loading fails', async () => {
    mockUseChildProfiles.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: null, profile: null });
    await render(<HomeTab />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText('Retry')).toBeTruthy();
  });

  it('presents the active child as a profile card with their world', async () => {
    mockUseChildProfiles.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0', profile });
    await render(<HomeTab />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Hi, Mia!')).toBeTruthy();
    expect(screen.getByText('Flower · early age band')).toBeTruthy();
    expect(screen.getByText('Your world: WonderSprout Grove')).toBeTruthy();
    fireEvent.press(screen.getByText('Start playing'));
    expect(mockPush).toHaveBeenCalledWith('/play');
  });

  it('shows an empty setup prompt with a link to the parent area when no child is active', async () => {
    mockUseChildProfiles.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ activeChildId: null, profile: null });
    await render(<HomeTab />, { wrapper: SafeAreaWrapper });
    expect(screen.getByText('Pick a child profile')).toBeTruthy();
    fireEvent.press(screen.getByText('Open parent area'));
    expect(mockPush).toHaveBeenCalledWith('/parent');
  });
});
