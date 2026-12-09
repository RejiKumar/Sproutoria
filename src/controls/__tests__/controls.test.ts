import { beforeEach, describe, expect, it } from '@jest/globals';

import {
  defaultControls,
  emptyUsage,
  isTimeUp,
  normaliseControls,
  remainingSeconds,
  usageForDay,
  useControlsStore,
} from '@/controls';
import { applyPlay, emptyStreak } from '@/streak';

describe('screen-time rules', () => {
  it('has no limit by default', () => {
    expect(remainingSeconds(defaultControls(), emptyUsage('2026-11-10'))).toBeNull();
    expect(isTimeUp(defaultControls(), emptyUsage('2026-11-10'))).toBe(false);
  });

  it('counts down and never goes negative; a bonus adds time', () => {
    const controls = { dailyGoal: 3, dailyLimitMinutes: 15 };
    const usage = { day: '2026-11-10', usedSeconds: 800, bonusSeconds: 0 };
    expect(remainingSeconds(controls, usage)).toBe(100);
    expect(isTimeUp(controls, { ...usage, usedSeconds: 2000 })).toBe(true);
    expect(isTimeUp(controls, { ...usage, usedSeconds: 2000, bonusSeconds: 1200 })).toBe(false);
  });

  it('treats a stale day as a fresh day', () => {
    const stale = { day: '2026-11-09', usedSeconds: 9999, bonusSeconds: 900 };
    expect(usageForDay(stale, '2026-11-10')).toEqual(emptyUsage('2026-11-10'));
  });

  it('normalises bad stored settings', () => {
    expect(normaliseControls({ dailyGoal: 99, dailyLimitMinutes: 7 })).toEqual(defaultControls());
    expect(normaliseControls({ dailyGoal: 2, dailyLimitMinutes: 30 })).toEqual({
      dailyGoal: 2,
      dailyLimitMinutes: 30,
    });
  });
});

describe('controls store', () => {
  beforeEach(() => {
    useControlsStore.setState({ controlsByChild: {}, usageByChild: {} });
  });

  it('sets a per-child goal and limit', () => {
    useControlsStore.getState().setDailyGoal('a', 5);
    useControlsStore.getState().setDailyLimit('a', 30);
    expect(useControlsStore.getState().controlsByChild.a).toEqual({
      dailyGoal: 5,
      dailyLimitMinutes: 30,
    });
    expect(useControlsStore.getState().controlsByChild.b).toBeUndefined();
  });

  it('accumulates usage within a day and resets on a new day', () => {
    const day1 = new Date(2026, 10, 10, 9);
    useControlsStore.getState().addUsage('a', 15, day1);
    useControlsStore.getState().addUsage('a', 15, day1);
    expect(useControlsStore.getState().usageByChild.a.usedSeconds).toBe(30);
    useControlsStore.getState().addUsage('a', 15, new Date(2026, 10, 11, 9));
    expect(useControlsStore.getState().usageByChild.a.usedSeconds).toBe(15);
  });

  it('grants bonus minutes', () => {
    useControlsStore.getState().grantBonus('a', 15, new Date(2026, 10, 10));
    expect(useControlsStore.getState().usageByChild.a.bonusSeconds).toBe(900);
  });
});

describe('configurable daily goal', () => {
  it('reaches the goal at the chosen count', () => {
    let s = emptyStreak();
    const flags: boolean[] = [];
    for (let i = 0; i < 3; i += 1) {
      const out = applyPlay(s, new Date(2026, 10, 10), 2);
      flags.push(out.goalJustReached);
      s = out.state;
    }
    expect(flags).toEqual([false, true, false]);
  });
});
