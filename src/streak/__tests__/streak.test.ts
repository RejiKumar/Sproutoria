import { describe, expect, it } from '@jest/globals';

import {
  applyPlay,
  dayKey,
  emptyStreak,
  normaliseStreak,
  streakAtRisk,
  todayProgress,
  visibleStreak,
} from '@/streak';

const day = (d: number, h = 10) => new Date(2026, 10, d, h);

describe('streak rules', () => {
  it('starts a streak on the first play', () => {
    const { state } = applyPlay(emptyStreak(), day(10));
    expect(state).toMatchObject({ streak: 1, todayCount: 1, lastPlayDay: '2026-11-10' });
  });

  it('counts several plays on one day without growing the streak', () => {
    let s = applyPlay(emptyStreak(), day(10)).state;
    s = applyPlay(s, day(10, 15)).state;
    expect(s).toMatchObject({ streak: 1, todayCount: 2 });
  });

  it('reports the daily goal exactly once, on the third play', () => {
    let s = emptyStreak();
    const flags: boolean[] = [];
    for (let i = 0; i < 5; i += 1) {
      const out = applyPlay(s, day(10));
      flags.push(out.goalJustReached);
      s = out.state;
    }
    expect(flags).toEqual([false, false, true, false, false]);
  });

  it('extends on consecutive days and resets after a gap', () => {
    let s = applyPlay(emptyStreak(), day(10)).state;
    s = applyPlay(s, day(11)).state;
    expect(s.streak).toBe(2);
    s = applyPlay(s, day(14)).state;
    expect(s).toMatchObject({ streak: 1, bestStreak: 2 });
  });

  it('flags a milestone when the streak reaches 3', () => {
    let s = applyPlay(emptyStreak(), day(10)).state;
    s = applyPlay(s, day(11)).state;
    expect(applyPlay(s, day(12)).milestone).toBe(3);
  });

  it('handles month boundaries', () => {
    const a = applyPlay(emptyStreak(), new Date(2026, 9, 31, 12)).state;
    expect(applyPlay(a, new Date(2026, 10, 1, 12)).state.streak).toBe(2);
  });

  it('keeps a streak visible until the day after the last play ends', () => {
    const s = applyPlay(emptyStreak(), day(10)).state;
    expect(visibleStreak(s, day(11))).toBe(1);
    expect(streakAtRisk(s, day(11))).toBe(true);
    expect(visibleStreak(s, day(12))).toBe(0);
    expect(todayProgress(s, day(11))).toBe(0);
  });

  it('normalises corrupt persisted data', () => {
    expect(normaliseStreak({ lastPlayDay: 'x', streak: -2, todayCount: 'a' })).toEqual(
      emptyStreak(),
    );
    expect(dayKey(day(5))).toBe('2026-11-05');
  });
});
