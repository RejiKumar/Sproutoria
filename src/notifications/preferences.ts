export interface NotificationPreferences {
  enabled: boolean;
  weeklySummaryDay: number;
  weeklySummaryTime: string;
}

export const defaultNotificationPreferences: NotificationPreferences = {
  enabled: false,
  weeklySummaryDay: 0,
  weeklySummaryTime: '18:00',
};

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface PreferenceError {
  message: string;
}

export type PreferencesValidationResult =
  { ok: true; errors: PreferenceError[] } | { ok: false; errors: PreferenceError[] };

export function validatePreferences(value: unknown): PreferencesValidationResult {
  const errors: PreferenceError[] = [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, errors: [{ message: 'Notification preferences must be an object.' }] };
  }
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.enabled !== 'boolean') {
    errors.push({ message: 'enabled must be a boolean.' });
  }
  if (
    typeof candidate.weeklySummaryDay !== 'number' ||
    !Number.isInteger(candidate.weeklySummaryDay) ||
    candidate.weeklySummaryDay < 0 ||
    candidate.weeklySummaryDay > 6
  ) {
    errors.push({
      message: 'weeklySummaryDay must be an integer from 0 (Sunday) to 6 (Saturday).',
    });
  }
  if (typeof candidate.weeklySummaryTime !== 'string' || !HHMM.test(candidate.weeklySummaryTime)) {
    errors.push({ message: 'weeklySummaryTime must match HH:mm (24-hour).' });
  }
  return errors.length === 0 ? { ok: true, errors: [] } : { ok: false, errors };
}

export function normalizePreferences(value: unknown): NotificationPreferences {
  const base: NotificationPreferences = { ...defaultNotificationPreferences };
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return base;
  }
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.enabled === 'boolean') {
    base.enabled = candidate.enabled;
  }
  if (
    typeof candidate.weeklySummaryDay === 'number' &&
    Number.isInteger(candidate.weeklySummaryDay) &&
    candidate.weeklySummaryDay >= 0 &&
    candidate.weeklySummaryDay <= 6
  ) {
    base.weeklySummaryDay = candidate.weeklySummaryDay;
  }
  if (typeof candidate.weeklySummaryTime === 'string' && HHMM.test(candidate.weeklySummaryTime)) {
    base.weeklySummaryTime = candidate.weeklySummaryTime;
  }
  return base;
}
