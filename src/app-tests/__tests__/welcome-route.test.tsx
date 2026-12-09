import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { PropsWithChildren } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { fireEvent, render, screen } from '@testing-library/react-native';

import WelcomeScreen from '../../../app/welcome';
import { ONBOARDING_STEPS, useOnboardingStore } from '@/onboarding';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace }) }));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function SafeAreaWrapper({ children }: PropsWithChildren) {
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}

describe('welcome route', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    useOnboardingStore.setState({ hydrated: true, completed: false });
  });

  it('steps through every card and finishes on the world', async () => {
    await render(<WelcomeScreen />, { wrapper: SafeAreaWrapper });
    for (let i = 0; i < ONBOARDING_STEPS.length - 1; i += 1) {
      expect(screen.getByTestId('welcome-title')).toHaveTextContent(ONBOARDING_STEPS[i].title);
      await fireEvent.press(screen.getByLabelText('Next'));
    }
    await fireEvent.press(screen.getByLabelText("Let's go!"));
    expect(useOnboardingStore.getState().completed).toBe(true);
    expect(mockReplace).toHaveBeenCalledWith('/world');
  });

  it('can be skipped', async () => {
    await render(<WelcomeScreen />, { wrapper: SafeAreaWrapper });
    await fireEvent.press(screen.getByTestId('welcome-skip'));
    expect(useOnboardingStore.getState().completed).toBe(true);
  });
});
