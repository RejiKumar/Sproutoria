import { validatePreferences, type NotificationPreferences } from '@/notifications/preferences';

export type NotificationKind = 'weekly-parent-summary';

export interface NotificationRequest {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  data: { route: string };
}

export interface WeeklySummaryCounts {
  childCount: number;
}

const WEEKLY_SUMMARY_ID = 'weekly-parent-summary';
const WEEKLY_SUMMARY_TITLE = 'Weekly progress summary';
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function routeForKind(kind: NotificationKind): string {
  switch (kind) {
    case 'weekly-parent-summary':
      return '/parent';
  }
}

export function nextScheduleAt(prefs: NotificationPreferences, now: Date): Date | null {
  if (!prefs.enabled) {
    return null;
  }
  if (
    typeof prefs.weeklySummaryDay !== 'number' ||
    !Number.isInteger(prefs.weeklySummaryDay) ||
    prefs.weeklySummaryDay < 0 ||
    prefs.weeklySummaryDay > 6
  ) {
    return null;
  }
  if (typeof prefs.weeklySummaryTime !== 'string' || !HHMM.test(prefs.weeklySummaryTime)) {
    return null;
  }

  const [hours, minutes] = prefs.weeklySummaryTime.split(':').map(Number);
  const targetMinutes = hours * 60 + minutes;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const daysAhead = (prefs.weeklySummaryDay - now.getDay() + 7) % 7;
  const stillAheadToday =
    daysAhead === 0 && nowMinutes * 60 + now.getSeconds() < targetMinutes * 60;

  const next = new Date(now);
  next.setHours(hours, minutes, 0, 0);
  if (stillAheadToday) {
    return next;
  }
  if (daysAhead === 0) {
    next.setDate(next.getDate() + 7);
    return next;
  }
  next.setDate(next.getDate() + daysAhead);
  return next;
}

export function summaryNotification(
  prefs: NotificationPreferences,
  counts: WeeklySummaryCounts,
): NotificationRequest | null {
  if (!validatePreferences(prefs).ok) {
    return null;
  }
  if (!Number.isInteger(counts.childCount) || counts.childCount < 1) {
    return null;
  }
  const body =
    counts.childCount === 1
      ? "Your child's weekly learning summary is ready."
      : `Your ${counts.childCount} children's weekly learning summary is ready.`;
  return {
    id: WEEKLY_SUMMARY_ID,
    kind: 'weekly-parent-summary',
    title: WEEKLY_SUMMARY_TITLE,
    body,
    data: { route: routeForKind('weekly-parent-summary') },
  };
}
