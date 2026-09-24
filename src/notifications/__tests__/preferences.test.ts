import { describe, expect, it } from '@jest/globals';

import {
  defaultNotificationPreferences,
  normalizePreferences,
  validatePreferences,
} from '@/notifications/preferences';

describe('notification preferences', () => {
  it('defaults to off with Sunday 18:00', () => {
    expect(defaultNotificationPreferences).toEqual({
      enabled: false,
      weeklySummaryDay: 0,
      weeklySummaryTime: '18:00',
    });
  });

  it('accepts a valid preference object', () => {
    const result = validatePreferences({
      enabled: true,
      weeklySummaryDay: 3,
      weeklySummaryTime: '07:30',
    });
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('rejects a non-boolean enabled, out-of-range day, and malformed time', () => {
    const result = validatePreferences({
      enabled: 'yes',
      weeklySummaryDay: 7,
      weeklySummaryTime: '7:00',
    });
    expect(result.ok).toBe(false);
    expect(result.errors).toHaveLength(3);
  });

  it('rejects a non-object payload', () => {
    const result = validatePreferences('nope');
    expect(result.ok).toBe(false);
    expect(result.errors[0]?.message).toContain('must be an object');
  });

  it('folds corrupt persisted values back to defaults', () => {
    expect(
      normalizePreferences({ enabled: 'yes', weeklySummaryDay: 9, weeklySummaryTime: 'noon' }),
    ).toEqual(defaultNotificationPreferences);
    expect(normalizePreferences(null)).toEqual(defaultNotificationPreferences);
    expect(normalizePreferences({ enabled: true })).toEqual({
      ...defaultNotificationPreferences,
      enabled: true,
    });
  });
});
