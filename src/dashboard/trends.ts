import type { ProgressionState } from '@/progression/types';

export interface DayActivity {
  label: string;
  sessions: number;
  xp: number;
}

export interface WeeklyActivity {
  days: DayActivity[];
  peakSessions: number;
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function dayKey(ts: number): number {
  const date = new Date(ts);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function weeklyActivity(progress: ProgressionState, now = Date.now()): WeeklyActivity {
  const today = dayKey(now);
  const days: DayActivity[] = [];
  const buckets = new Map<number, DayActivity>();
  for (let offset = 0; offset < 7; offset += 1) {
    const key = today - offset * DAY_MS;
    const entry = { label: DAY_LABELS[new Date(key).getUTCDay()] ?? '?', sessions: 0, xp: 0 };
    buckets.set(key, entry);
    days.push(entry);
  }
  for (const session of progress.sessions) {
    const bucket = buckets.get(dayKey(session.completedAt));
    if (bucket) {
      bucket.sessions += 1;
      bucket.xp += session.xp;
    }
  }
  return { days, peakSessions: Math.max(0, ...days.map((day) => day.sessions)) };
}
