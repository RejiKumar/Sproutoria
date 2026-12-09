import { describe, expect, it } from '@jest/globals';

import {
  EVENT_ALLOWLIST,
  isAllowedEventName,
  sanitizeEvent,
  type AnalyticsEventName,
} from '@/analytics/events';

describe('event allowlist', () => {
  it('contains only namespaced functional events', () => {
    for (const name of EVENT_ALLOWLIST) {
      expect(name).toMatch(/^[a-z]+_[a-z_]+$/);
    }
  });

  it('recognizes allowlisted names only', () => {
    expect(isAllowedEventName('app_start')).toBe(true);
    expect(isAllowedEventName('session_completed')).toBe(true);
    expect(isAllowedEventName('purchase_completed')).toBe(false);
    expect(isAllowedEventName(undefined)).toBe(false);
    expect(isAllowedEventName(42)).toBe(false);
  });
});

describe('sanitizeEvent', () => {
  it('rejects events outside the allowlist', () => {
    expect(sanitizeEvent('random_event', { env: 'qa' })).toBeNull();
  });

  it('drops param keys outside the allowlist', () => {
    const sanitized = sanitizeEvent('app_start', {
      env: 'qa',
      version: '1.0.0',
      childNickname: 'Milo',
      email: 'parent@example.com',
    });
    expect(sanitized).toEqual({ name: 'app_start', params: { env: 'qa', version: '1.0.0' } });
  });

  it('drops non-scalar and sensitive values', () => {
    const sanitized = sanitizeEvent('session_completed', {
      env: 'qa',
      result: 'ok',
      count: 3,
      nested: { secret: true },
      array: [1, 2],
      bigint: BigInt(1),
    });
    expect(sanitized).toEqual({
      name: 'session_completed',
      params: { env: 'qa', result: 'ok', count: 3 },
    });
  });

  it('keeps only allowlisted keys when params is empty or malformed', () => {
    expect(sanitizeEvent('content_updated')).toEqual({ name: 'content_updated', params: {} });
    expect(
      sanitizeEvent('content_updated', 'not-an-object' as unknown as Record<string, unknown>),
    ).toEqual({
      name: 'content_updated',
      params: {},
    });
  });

  it('preserves type of the name through the allowlist', () => {
    const name: AnalyticsEventName = 'child_added';
    expect(sanitizeEvent(name, { result: 'ok' })?.name).toBe('child_added');
  });
});
