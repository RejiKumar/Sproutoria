import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { PropsWithChildren } from 'react';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { ParentGate } from '@/components/parent-gate';

const mockUseAuth = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

jest.mock('@/auth/hooks', () => ({
  useAuth: () => mockUseAuth(),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function SafeAreaWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

describe('ParentGate', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders a loading state while auth is loading', async () => {
    mockUseAuth.mockReturnValue({ status: 'loading', isSignedIn: false });
    await render(
      <ParentGate>
        <Text>protected content</Text>
      </ParentGate>,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('Loading…')).toBeTruthy();
    expect(screen.queryByText('protected content')).toBeNull();
  });

  it('prompts the parent to sign in when signed out', async () => {
    mockUseAuth.mockReturnValue({ status: 'signedOut', isSignedIn: false });
    await render(
      <ParentGate>
        <Text>protected content</Text>
      </ParentGate>,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('This area is for parents.')).toBeTruthy();
    expect(screen.getByText('Sign in')).toBeTruthy();
    // A signed-out parent must always have a way out of the gate.
    expect(screen.getByLabelText('Back')).toBeTruthy();
    expect(screen.queryByText('protected content')).toBeNull();
  });

  it('renders children when signed in', async () => {
    mockUseAuth.mockReturnValue({ status: 'signedIn', isSignedIn: true, uid: 'uid-1' });
    await render(
      <ParentGate>
        <Text>protected content</Text>
      </ParentGate>,
      { wrapper: SafeAreaWrapper },
    );
    expect(screen.getByText('protected content')).toBeTruthy();
  });
});
