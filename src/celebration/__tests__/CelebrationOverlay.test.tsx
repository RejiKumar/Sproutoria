import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { CelebrationOverlay } from '@/celebration/CelebrationOverlay';
import type { CelebrationPlan } from '@/motion/celebrate';
import { ReduceMotionContext } from '@/motion/reduce-motion';

const burstPlan: CelebrationPlan = {
  burst: true,
  gameName: 'Counting',
  score: 100,
  accuracyPercent: 80,
  rewardedNames: ['Sticker', 'Buddy'],
  starCount: 2,
};

describe('CelebrationOverlay', () => {
  it('shows the celebration summary with a confetti burst when earned', async () => {
    await render(<CelebrationOverlay plan={burstPlan} onDismiss={() => undefined} />);
    expect(screen.getByTestId('celebration-overlay')).toBeTruthy();
    expect(screen.getByText('Hooray, Counting!')).toBeTruthy();
    expect(screen.getByText('You earned: Sticker, Buddy')).toBeTruthy();
    expect(screen.getByText('★★ of 3 stars')).toBeTruthy();
    expect(screen.getByTestId('confetti-burst')).toBeTruthy();
  });

  it('shows a static summary without confetti when reduce motion is on', async () => {
    await render(
      <ReduceMotionContext.Provider value={true}>
        <CelebrationOverlay plan={burstPlan} onDismiss={() => undefined} />
      </ReduceMotionContext.Provider>,
    );
    expect(screen.getByText('Hooray, Counting!')).toBeTruthy();
    expect(screen.queryByTestId('confetti-burst')).toBeNull();
  });

  it('keeps static when the plan declares no burst', async () => {
    await render(
      <CelebrationOverlay plan={{ ...burstPlan, burst: false }} onDismiss={() => undefined} />,
    );
    expect(screen.getByText('Hooray, Counting!')).toBeTruthy();
    expect(screen.queryByTestId('confetti-burst')).toBeNull();
  });

  it('hides reward names and stars when there are none', async () => {
    await render(
      <CelebrationOverlay
        plan={{ ...burstPlan, rewardedNames: [], starCount: 0, burst: false }}
        onDismiss={() => undefined}
      />,
    );
    expect(screen.queryByTestId('celebration-rewards')).toBeNull();
    expect(screen.getByText('No stars this time')).toBeTruthy();
  });

  it('fires the dismiss action', async () => {
    const onDismiss = jest.fn();
    await render(<CelebrationOverlay plan={burstPlan} onDismiss={onDismiss} />);
    fireEvent.press(screen.getByText('Nice!'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
