import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

const mockSignUp = jest.fn(async () => true);
const mockSignIn = jest.fn(async () => true);

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
}));
jest.mock('@/design-system/BackButton', () => ({ BackButton: () => null }));
jest.mock('@/design-system/Screen', () => ({
  Screen: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('@/auth', () => ({
  useAuth: () => ({ error: null, pending: false }),
  useAuthActions: () => ({
    signIn: mockSignIn,
    signUp: mockSignUp,
    signInWithGoogle: jest.fn(),
    clearError: jest.fn(),
  }),
  useGoogleSignInFlow: () => ({ flow: null, configured: false }),
}));

import SignInScreen from '../../../app/sign-in';

describe('sign-in screen', () => {
  it('shows and hides the password', async () => {
    await render(<SignInScreen />);
    expect(screen.getByTestId('auth-password').props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByTestId('auth-password-toggle'));
    expect(screen.getByTestId('auth-password').props.secureTextEntry).toBe(false);
    await fireEvent.press(screen.getByTestId('auth-password-toggle'));
    expect(screen.getByTestId('auth-password').props.secureTextEntry).toBe(true);
  });

  it('create account asks for a matching confirmation before calling sign up', async () => {
    await render(<SignInScreen />);
    await fireEvent.press(screen.getByTestId('auth-mode-signUp'));
    await fireEvent.changeText(screen.getByTestId('auth-email'), 'a@b.com');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'secret1');
    await fireEvent.changeText(screen.getByTestId('auth-confirm'), 'different');
    await fireEvent.press(screen.getAllByText('Create account').slice(-1)[0]);
    expect(screen.getByText('The two passwords do not match.')).toBeTruthy();
    expect(mockSignUp).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('auth-confirm'), 'secret1');
    await fireEvent.press(screen.getAllByText('Create account').slice(-1)[0]);
    expect(mockSignUp).toHaveBeenCalledWith('a@b.com', 'secret1');
  });
});
