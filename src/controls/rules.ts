export const GOAL_OPTIONS = [1, 2, 3, 4, 5] as const;
export const DEFAULT_DAILY_GOAL = 3;
/** Daily screen-time choices in minutes; null means no limit. */
export const LIMIT_OPTIONS = [null, 15, 30, 45, 60] as const;
export const BONUS_MINUTES = 15;

export interface ChildControls {
  dailyGoal: number;
  /** Minutes of app time per day, or null for no limit. */
  dailyLimitMinutes: number | null;
}

export interface DayUsage {
  /** Local day (YYYY-MM-DD) these counters belong to; they reset when the day changes. */
  day: string;
  usedSeconds: number;
  bonusSeconds: number;
}

export function defaultControls(): ChildControls {
  return { dailyGoal: DEFAULT_DAILY_GOAL, dailyLimitMinutes: null };
}

export function emptyUsage(day: string): DayUsage {
  return { day, usedSeconds: 0, bonusSeconds: 0 };
}

/** Usage for `day`: a stale day's counters are treated as a fresh day. */
export function usageForDay(usage: DayUsage | undefined, day: string): DayUsage {
  return usage && usage.day === day ? usage : emptyUsage(day);
}

/** Seconds left today, or null when there is no limit. Never negative. */
export function remainingSeconds(controls: ChildControls, usage: DayUsage): number | null {
  if (controls.dailyLimitMinutes === null) {
    return null;
  }
  return Math.max(0, controls.dailyLimitMinutes * 60 + usage.bonusSeconds - usage.usedSeconds);
}

export function isTimeUp(controls: ChildControls, usage: DayUsage): boolean {
  return remainingSeconds(controls, usage) === 0;
}

export function formatMinutes(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

function wholeNumber(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    ? value
    : null;
}

export function normaliseControls(value: unknown): ChildControls {
  const v = (value ?? {}) as Partial<ChildControls>;
  const limit = (LIMIT_OPTIONS as readonly (number | null)[]).includes(
    v.dailyLimitMinutes as number | null,
  )
    ? (v.dailyLimitMinutes as number | null)
    : null;
  return {
    dailyGoal: wholeNumber(v.dailyGoal, 1, 5) ?? DEFAULT_DAILY_GOAL,
    dailyLimitMinutes: limit,
  };
}

export function normaliseUsage(value: unknown): DayUsage | undefined {
  const v = value as Partial<DayUsage> | null | undefined;
  if (!v || typeof v.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.day)) {
    return undefined;
  }
  const secs = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0);
  return { day: v.day, usedSeconds: secs(v.usedSeconds), bonusSeconds: secs(v.bonusSeconds) };
}
