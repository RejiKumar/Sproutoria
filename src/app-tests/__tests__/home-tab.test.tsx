import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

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

describe('HomeTab', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a loading state while child profiles are pending', async () => {
    mockUseChildProfiles.mockReturnValue({ isLoading: true, isError: false, refetch: jest.fn() });
    mockUseActiveChild.mockReturnValue({ profile: null });
    await render(<HomeTab />);
    expect(screen.getByText('Loading…')).toBeTruthy();
  });

  it('shows an error state with retry when loading fails', async () => {
    mockUseChildProfiles.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ profile: null });
    await render(<HomeTab />);
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText('Retry')).toBeTruthy();
  });

  it('greets the active child by nickname when one is active', async () => {
    mockUseChildProfiles.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({
      profile: { childId: 'slot0', nickname: 'Mia', avatarId: 'sprout-flower' },
    });
    await render(<HomeTab />);
    expect(screen.getByText('Welcome, Mia!')).toBeTruthy();
  });

  it('shows an empty setup prompt with a link to the parent area when no child is active', async () => {
    mockUseChildProfiles.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockUseActiveChild.mockReturnValue({ profile: null });
    await render(<HomeTab />);
    expect(screen.getByText('Pick a child profile')).toBeTruthy();
    fireEvent.press(screen.getByText('Open parent area'));
    expect(mockPush).toHaveBeenCalledWith('/parent');
  });
});
