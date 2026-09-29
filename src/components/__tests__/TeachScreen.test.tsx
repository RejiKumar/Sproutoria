import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { PropsWithChildren } from 'react';
import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { TeachScreen } from '@/components/TeachScreen';

const mockUseActiveChild = jest.fn();

jest.mock('@/parents', () => ({
  useActiveChild: () => mockUseActiveChild(),
}));

const insets = { top: 0, right: 0, bottom: 0, left: 0 };

function renderTeach() {
  return render(
    <TeachScreen sequenceId="count-together" onFinish={jest.fn()} onDone={jest.fn()} />,
    {
      wrapper: ({ children }: PropsWithChildren) => (
        <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>
      ),
    },
  );
}

describe('Teach Sprout', () => {
  beforeEach(() => {
    mockUseActiveChild.mockReturnValue({ activeChildId: 'slot0' });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('asks for a child before the walkthrough', async () => {
    mockUseActiveChild.mockReturnValue({ activeChildId: null });
    await renderTeach();
    expect(screen.getByText('No sprout yet')).toBeTruthy();
  });

  it('shows the step counter and only records on the final step', async () => {
    const user = userEvent.setup();
    await renderTeach();

    expect(screen.getByText('Step 1 of 4')).toBeTruthy();
    expect(screen.getByText('Count out loud')).toBeTruthy();
    expect(screen.queryByLabelText('Finish Teach Sprout')).toBeNull();

    await user.press(screen.getByLabelText('Next Teach Sprout step'));
    expect(screen.getByText('Step 2 of 4')).toBeTruthy();
    expect(screen.queryByLabelText('Finish Teach Sprout')).toBeNull();

    await user.press(screen.getByLabelText('Next Teach Sprout step'));
    await user.press(screen.getByLabelText('Next Teach Sprout step'));
    expect(screen.getByText('Step 4 of 4')).toBeTruthy();
    expect(screen.getByLabelText('Finish Teach Sprout')).toBeTruthy();
  });

  it('records only the completed sequence id when the child finishes', async () => {
    const user = userEvent.setup();
    const onFinish = jest.fn();
    const onDone = jest.fn();
    await render(<TeachScreen sequenceId="count-together" onFinish={onFinish} onDone={onDone} />, {
      wrapper: ({ children }: PropsWithChildren) => (
        <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>
      ),
    });

    await user.press(screen.getByLabelText('Next Teach Sprout step'));
    await user.press(screen.getByLabelText('Next Teach Sprout step'));
    await user.press(screen.getByLabelText('Next Teach Sprout step'));
    await user.press(screen.getByLabelText('Finish Teach Sprout'));

    await waitFor(() => expect(onFinish).toHaveBeenCalledWith('count-together'));
    expect(onDone).toHaveBeenCalled();
  });
});
