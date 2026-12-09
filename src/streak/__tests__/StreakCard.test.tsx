import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { applyPlay, emptyStreak, StreakCard, streakMessage } from '@/streak';

const now = new Date(2026, 10, 10, 12);

describe('StreakCard', () => {
  it('invites a new child to start a streak', async () => {
    await render(<StreakCard state={emptyStreak()} now={now} />);
    expect(screen.getByTestId('streak-count')).toHaveTextContent('🔥 0');
    expect(screen.getAllByTestId('goal-dot-empty')).toHaveLength(3);
  });

  it('fills dots and celebrates when the goal is met', async () => {
    let s = emptyStreak();
    for (let i = 0; i < 3; i += 1) {
      s = applyPlay(s, now).state;
    }
    await render(<StreakCard state={s} now={now} />);
    expect(screen.getAllByTestId('goal-dot-full')).toHaveLength(3);
    expect(streakMessage(s, now)).toContain('Daily goal complete');
  });

  it('warns when yesterday’s streak is at risk', () => {
    const s = applyPlay(emptyStreak(), new Date(2026, 10, 9, 12)).state;
    expect(streakMessage(s, now)).toContain('keep your 1-day streak');
  });
});
