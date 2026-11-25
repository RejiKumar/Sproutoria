/** Games a child plays in one day to complete the daily goal. */
export const DAILY_GOAL = 3;
export const STREAK_MILESTONES = [3, 7, 14, 30] as const;

export interface StreakState {
  /** Local calendar day (YYYY-MM-DD) of the last completed play, or null. */
  lastPlayDay: string | null;
  streak: number;
  bestStreak: number;
  /** Plays completed on `lastPlayDay`. */
  todayCount: number;
}

export function emptyStreak(): StreakState {
  return { lastPlayDay: null, streak: 0, bestStreak: 0, todayCount: 0 };
}

/** Local calendar day key. Local (not UTC) so "today" matches the child's own day. */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function previousDay(date: Date): string {
  return dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
}

export interface PlayOutcome {
  state: StreakState;
  goalJustReached: boolean;
  /** Set when this play moved the streak onto a milestone value. */
  milestone: number | null;
}

/** Applies one completed play. Pure: the clock is a parameter. */
export function applyPlay(state: StreakState, now: Date, goal: number = DAILY_GOAL): PlayOutcome {
  const today = dayKey(now);
  const sameDay = state.lastPlayDay === today;
  const previousCount = sameDay ? state.todayCount : 0;
  const todayCount = previousCount + 1;
  const streak = sameDay
    ? state.streak
    : state.lastPlayDay === previousDay(now)
      ? state.streak + 1
      : 1;

  const next: StreakState = {
    lastPlayDay: today,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    todayCount,
  };
  const milestone =
    !sameDay && (STREAK_MILESTONES as readonly number[]).includes(streak) ? streak : null;
  return {
    state: next,
    goalJustReached: previousCount < goal && todayCount === goal,
    milestone,
  };
}

/** The streak to show: a streak survives until the end of the day after the last play. */
export function visibleStreak(state: StreakState, now: Date): number {
  if (!state.lastPlayDay) {
    return 0;
  }
  return state.lastPlayDay === dayKey(now) || state.lastPlayDay === previousDay(now)
    ? state.streak
    : 0;
}

export function todayProgress(state: StreakState, now: Date, goal: number = DAILY_GOAL): number {
  return state.lastPlayDay === dayKey(now) ? Math.min(state.todayCount, goal) : 0;
}

/** True when the streak is alive but today has no play yet. */
export function streakAtRisk(state: StreakState, now: Date): boolean {
  return visibleStreak(state, now) > 0 && state.lastPlayDay !== dayKey(now);
}

function wholeNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0;
}

export function normaliseStreak(value: unknown): StreakState {
  const v = (value ?? {}) as Partial<StreakState>;
  return {
    lastPlayDay:
      typeof v.lastPlayDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.lastPlayDay)
        ? v.lastPlayDay
        : null,
    streak: wholeNumber(v.streak),
    bestStreak: wholeNumber(v.bestStreak),
    todayCount: wholeNumber(v.todayCount),
  };
}
