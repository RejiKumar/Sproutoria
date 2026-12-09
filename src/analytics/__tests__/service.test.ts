import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';

import {
  getAnalyticsService,
  NoopAnalyticsService,
  setAnalyticsServiceForTesting,
  type AnalyticsService,
} from '@/analytics/service';

class RecordingService implements AnalyticsService {
  available = true;
  events: string[] = [];

  setEnabled(_enabled: boolean): void {}

  logEvent(name: string, _params?: Record<string, unknown>): void {
    this.events.push(name);
  }
}

describe('createAnalyticsService', () => {
  const originalEnv = process.env.EXPO_PUBLIC_ANALYTICS_ENABLED;

  beforeEach(() => {
    delete process.env.EXPO_PUBLIC_ANALYTICS_ENABLED;
    setAnalyticsServiceForTesting(null);
  });

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.EXPO_PUBLIC_ANALYTICS_ENABLED;
    } else {
      process.env.EXPO_PUBLIC_ANALYTICS_ENABLED = originalEnv;
    }
    setAnalyticsServiceForTesting(null);
  });

  it('returns an inert no-op service by default', () => {
    const service = getAnalyticsService();
    expect(service).toBeInstanceOf(NoopAnalyticsService);
    expect(service.available).toBe(false);
    expect(() => service.logEvent('app_start')).not.toThrow();
  });

  it('stays inert even when the feature flag is enabled (native SDK deferred)', () => {
    process.env.EXPO_PUBLIC_ANALYTICS_ENABLED = 'true';
    setAnalyticsServiceForTesting(null);
    expect(getAnalyticsService().available).toBe(false);
  });

  it('restores the default when the testing seam is cleared', () => {
    setAnalyticsServiceForTesting(new RecordingService());
    expect(getAnalyticsService().available).toBe(true);
    setAnalyticsServiceForTesting(null);
    expect(getAnalyticsService().available).toBe(false);
  });
});
