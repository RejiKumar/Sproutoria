import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { TimeUpOverlay, useControlsStore } from '@/controls';
import { useParentStore } from '@/parents';
import { dayKey } from '@/streak';

describe('TimeUpOverlay', () => {
  beforeEach(() => {
    useParentStore.setState({ activeChildId: 'slot0' });
    useControlsStore.setState({
      controlsByChild: { slot0: { dailyGoal: 3, dailyLimitMinutes: 15 } },
      usageByChild: { slot0: { day: dayKey(new Date()), usedSeconds: 900, bonusSeconds: 0 } },
    });
  });

  it('covers the app when time is up and a correct grown-up answer adds time', async () => {
    await render(<TimeUpOverlay />);
    expect(screen.getByText('Time for a rest!')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Ask a grown-up'));
    const question = screen.getByTestId('time-up-question').props.children as string;
    const [, a, b] = /what is (\d+) × (\d+)/.exec(question)!;
    await fireEvent.changeText(screen.getByTestId('time-up-answer'), '1');
    await fireEvent.press(screen.getByLabelText('Add 15 minutes'));
    expect(screen.getByText('Not quite. Try again.')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('time-up-answer'), String(Number(a) * Number(b)));
    await fireEvent.press(screen.getByLabelText('Add 15 minutes'));
    expect(screen.queryByTestId('time-up-overlay')).toBeNull();
  });

  it('renders nothing when there is no limit', async () => {
    useControlsStore.setState({ controlsByChild: {}, usageByChild: {} });
    await render(<TimeUpOverlay />);
    expect(screen.queryByTestId('time-up-overlay')).toBeNull();
  });
});
