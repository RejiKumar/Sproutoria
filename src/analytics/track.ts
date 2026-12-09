import { sanitizeEvent } from '@/analytics/events';
import { getAnalyticsService } from '@/analytics/service';
import { selectAnalyticsOptIn, usePrivacyStore } from '@/privacy/store';

export function isAnalyticsEnabledForBuild(): boolean {
  return process.env.EXPO_PUBLIC_ANALYTICS_ENABLED === 'true';
}

export function trackEvent(name: string, params?: Record<string, unknown>): void {
  const service = getAnalyticsService();
  if (!service.available) {
    return;
  }
  if (!isAnalyticsEnabledForBuild()) {
    return;
  }
  if (!selectAnalyticsOptIn(usePrivacyStore.getState())) {
    return;
  }
  const event = sanitizeEvent(name, params);
  if (!event) {
    return;
  }
  service.logEvent(event.name, event.params);
}
