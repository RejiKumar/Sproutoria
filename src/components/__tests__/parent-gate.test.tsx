import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ParentGate } from '@/components/parent-gate';

const mockUseAuth = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

jest.mock('@/auth/hooks', () => ({
  useAuth: () => mockUseAuth(),
}));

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
    );
    expect(screen.getByText('This area is for parents.')).toBeTruthy();
    expect(screen.getByText('Sign in')).toBeTruthy();
    expect(screen.queryByText('protected content')).toBeNull();
  });

  it('renders children when signed in', async () => {
    mockUseAuth.mockReturnValue({ status: 'signedIn', isSignedIn: true, uid: 'uid-1' });
    await render(
      <ParentGate>
        <Text>protected content</Text>
      </ParentGate>,
    );
    expect(screen.getByText('protected content')).toBeTruthy();
  });
});
