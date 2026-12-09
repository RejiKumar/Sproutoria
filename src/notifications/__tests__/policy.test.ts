import { describe, expect, it } from '@jest/globals';

import {
  defaultNotificationPreferences,
  type NotificationPreferences,
} from '@/notifications/preferences';
import { nextScheduleAt, routeForKind, summaryNotification } from '@/notifications/policy';

function prefs(overrides: Partial<NotificationPreferences>): NotificationPreferences {
  return { ...defaultNotificationPreferences, enabled: true, ...overrides };
}

describe('nextScheduleAt', () => {
  it('returns null when disabled', () => {
    expect(
      nextScheduleAt({ ...defaultNotificationPreferences, enabled: false }, new Date(2026, 8, 25)),
    ).toBeNull();
  });

  it('returns null for an out-of-range day or malformed time', () => {
    const now = new Date(2026, 8, 25, 12, 0, 0);
    expect(nextScheduleAt(prefs({ weeklySummaryDay: 9 }), now)).toBeNull();
    expect(nextScheduleAt(prefs({ weeklySummaryTime: '18-00' }), now)).toBeNull();
    expect(nextScheduleAt(prefs({ weeklySummaryTime: '24:00' }), now)).toBeNull();
  });

  it('stays in the current week when the target is still ahead', () => {
    // Friday 2026-09-25 12:00 → Sunday 2026-09-27 18:00
    const now = new Date(2026, 8, 25, 12, 0, 0);
    const next = nextScheduleAt(prefs({ weeklySummaryDay: 0, weeklySummaryTime: '18:00' }), now);
    expect(next).toEqual(new Date(2026, 8, 27, 18, 0, 0));
  });

  it('selects the same day later today when the target is ahead', () => {
    // Monday 2026-09-28 09:00 → Monday 2026-09-28 18:00
    const now = new Date(2026, 8, 28, 9, 0, 0);
    const next = nextScheduleAt(prefs({ weeklySummaryDay: 1, weeklySummaryTime: '18:00' }), now);
    expect(next).toEqual(new Date(2026, 8, 28, 18, 0, 0));
  });

  it('rolls over a week when the target already passed exactly', () => {
    // Sunday 2026-09-27 18:00:00 → next Sunday 2026-10-04 18:00 (strictly future)
    const now = new Date(2026, 8, 27, 18, 0, 0);
    const next = nextScheduleAt(prefs({ weeklySummaryDay: 0, weeklySummaryTime: '18:00' }), now);
    expect(next).toEqual(new Date(2026, 9, 4, 18, 0, 0));
  });

  it('rolls over a week when called later the same day', () => {
    // Monday 2026-09-28 19:00 → Monday 2026-10-05 18:00
    const now = new Date(2026, 8, 28, 19, 0, 0);
    const next = nextScheduleAt(prefs({ weeklySummaryDay: 1, weeklySummaryTime: '18:00' }), now);
    expect(next).toEqual(new Date(2026, 9, 5, 18, 0, 0));
  });

  it('always schedules at most one occurrence', () => {
    const prefsValue = prefs({ weeklySummaryDay: 0, weeklySummaryTime: '18:00' });
    const now = new Date(2026, 8, 21, 10, 0, 0);
    const next = nextScheduleAt(prefsValue, now);
    expect(next).not.toBeNull();
    expect(next!.getTime()).toBeGreaterThan(now.getTime());
    const following = nextScheduleAt(prefsValue, next!);
    expect(following!.getTime()).toBeGreaterThan(next!.getTime());
    expect(following!.getTime()).toBeLessThanOrEqual(next!.getTime() + 7 * 24 * 60 * 60 * 1000);
  });
});

describe('summaryNotification', () => {
  it('builds stable, neutral copy with a parent deep link', () => {
    expect(summaryNotification(defaultNotificationPreferences, { childCount: 1 })).toEqual({
      id: 'weekly-parent-summary',
      kind: 'weekly-parent-summary',
      title: 'Weekly progress summary',
      body: "Your child's weekly learning summary is ready.",
      data: { route: '/parent' },
    });
    expect(routeForKind('weekly-parent-summary')).toBe('/parent');
  });

  it('pluralises the body for multiple children', () => {
    const request = summaryNotification(defaultNotificationPreferences, { childCount: 3 });
    expect(request?.body).toBe("Your 3 children's weekly learning summary is ready.");
  });

  it('returns null for invalid preferences or an invalid child count', () => {
    expect(
      summaryNotification(
        { enabled: true, weeklySummaryDay: 9, weeklySummaryTime: '18:00' },
        { childCount: 1 },
      ),
    ).toBeNull();
    expect(summaryNotification(defaultNotificationPreferences, { childCount: 0 })).toBeNull();
  });
});
