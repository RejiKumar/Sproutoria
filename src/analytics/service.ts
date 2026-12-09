export interface AnalyticsService {
  readonly available: boolean;
  setEnabled(enabled: boolean): void;
  logEvent(name: string, params?: Record<string, unknown>): void;
}

export class NoopAnalyticsService implements AnalyticsService {
  readonly available = false;

  setEnabled(_enabled: boolean): void {}

  logEvent(_name: string, _params?: Record<string, unknown>): void {}
}

export function createAnalyticsService(): AnalyticsService {
  if (process.env.EXPO_PUBLIC_ANALYTICS_ENABLED === 'true') {
    // The native analytics SDK requires a credentialed release; still inert this stage.
  }
  return new NoopAnalyticsService();
}

let activeAnalytics: AnalyticsService = createAnalyticsService();

export function getAnalyticsService(): AnalyticsService {
  return activeAnalytics;
}

export function setAnalyticsServiceForTesting(service: AnalyticsService | null): void {
  activeAnalytics = service ?? createAnalyticsService();
}
