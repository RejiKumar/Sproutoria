export type AnalyticsEventName =
  | 'app_start'
  | 'parent_area_opened'
  | 'content_updated'
  | 'session_completed'
  | 'child_added'
  | 'child_removed'
  | 'reminder_toggled'
  | 'privacy_option_changed'
  | 'local_data_erased'
  | 'adventure_started'
  | 'adventure_completed'
  | 'stage_completed'
  | 'chapter_completed'
  | 'discovery_unlocked'
  | 'creation_completed'
  | 'reward_unlocked';

export const EVENT_ALLOWLIST: readonly AnalyticsEventName[] = [
  'app_start',
  'parent_area_opened',
  'content_updated',
  'session_completed',
  'child_added',
  'child_removed',
  'reminder_toggled',
  'privacy_option_changed',
  'local_data_erased',
  'adventure_started',
  'adventure_completed',
  'stage_completed',
  'chapter_completed',
  'discovery_unlocked',
  'creation_completed',
  'reward_unlocked',
];

export type AnalyticsParamValue = string | number | boolean;

export const PARAM_KEY_ALLOWLIST: readonly string[] = ['env', 'result', 'count', 'version'];

export interface SanitizedEvent {
  name: AnalyticsEventName;
  params: Record<string, AnalyticsParamValue>;
}

export function isAllowedEventName(value: unknown): value is AnalyticsEventName {
  return typeof value === 'string' && (EVENT_ALLOWLIST as readonly string[]).includes(value);
}

export function sanitizeEvent(
  name: string,
  params?: Record<string, unknown>,
): SanitizedEvent | null {
  if (!isAllowedEventName(name)) {
    return null;
  }
  const sanitized: Record<string, AnalyticsParamValue> = {};
  if (params && typeof params === 'object' && !Array.isArray(params)) {
    for (const key of Object.keys(params)) {
      if (!PARAM_KEY_ALLOWLIST.includes(key)) {
        continue;
      }
      const value = params[key];
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
        continue;
      }
      sanitized[key] = value;
    }
  }
  return { name, params: sanitized };
}
