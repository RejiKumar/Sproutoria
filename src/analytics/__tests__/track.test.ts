import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { setAnalyticsServiceForTesting, type AnalyticsService } from '@/analytics/service';
import { trackEvent } from '@/analytics/track';
import { defaultPrivacyPreferences, usePrivacyStore } from '@/privacy/store';

class RecordingService implements AnalyticsService {
  available = true;
  logged: { name: string; params?: Record<string, unknown> }[] = [];

  setEnabled(_enabled: boolean): void {}

  logEvent(name: string, params?: Record<string, unknown>): void {
    this.logged.push({ name, params });
  }
}

const originalEnv = process.env.EXPO_PUBLIC_ANALYTICS_ENABLED;

describe('trackEvent', () => {
  let service: RecordingService;

  beforeEach(() => {
    service = new RecordingService();
    setAnalyticsServiceForTesting(service);
    usePrivacyStore.setState({ preferences: { ...defaultPrivacyPreferences } });
    process.env.EXPO_PUBLIC_ANALYTICS_ENABLED = 'true';
  });

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.EXPO_PUBLIC_ANALYTICS_ENABLED;
    } else {
      process.env.EXPO_PUBLIC_ANALYTICS_ENABLED = originalEnv;
    }
    setAnalyticsServiceForTesting(null);
    usePrivacyStore.setState({ preferences: { ...defaultPrivacyPreferences } });
    jest.clearAllMocks();
  });

  it('logs a sanitized event when every gate is open', () => {
    usePrivacyStore.setState({
      preferences: { ...defaultPrivacyPreferences, analyticsOptIn: true },
    });
    trackEvent('session_completed', {
      env: 'qa',
      result: 'ok',
      childNickname: 'Milo',
      email: 'parent@example.com',
      nested: { secret: true },
    });
    expect(service.logged).toEqual([
      { name: 'session_completed', params: { env: 'qa', result: 'ok' } },
    ]);
  });

  it('does not log without the parent opt-in', () => {
    trackEvent('app_start', { env: 'qa' });
    expect(service.logged).toEqual([]);
  });

  it('does not log when the build-level flag is off', () => {
    delete process.env.EXPO_PUBLIC_ANALYTICS_ENABLED;
    usePrivacyStore.setState({
      preferences: { ...defaultPrivacyPreferences, analyticsOptIn: true },
    });
    trackEvent('app_start', { env: 'qa' });
    expect(service.logged).toEqual([]);
  });

  it('does not log when the active service is inert', () => {
    setAnalyticsServiceForTesting(null);
    usePrivacyStore.setState({
      preferences: { ...defaultPrivacyPreferences, analyticsOptIn: true },
    });
    trackEvent('app_start');
    expect(service.logged).toEqual([]);
  });

  it('ignores events outside the allowlist', () => {
    usePrivacyStore.setState({
      preferences: { ...defaultPrivacyPreferences, analyticsOptIn: true },
    });
    trackEvent('malformed_event');
    expect(service.logged).toEqual([]);
  });
});
