import { describe, expect, it } from '@jest/globals';

import {
  defaultPrivacyPreferences,
  normalizePrivacyPreferences,
  selectAnalyticsOptIn,
  usePrivacyStore,
} from '@/privacy/store';

describe('privacy store', () => {
  it('defaults analytics opt-in to off', () => {
    expect(defaultPrivacyPreferences.analyticsOptIn).toBe(false);
  });

  it('normalizes malformed persisted values to the safe default', () => {
    expect(normalizePrivacyPreferences(undefined)).toEqual(defaultPrivacyPreferences);
    expect(normalizePrivacyPreferences('nope')).toEqual(defaultPrivacyPreferences);
    expect(normalizePrivacyPreferences([])).toEqual(defaultPrivacyPreferences);
    expect(normalizePrivacyPreferences({ analyticsOptIn: 'yes' })).toEqual(
      defaultPrivacyPreferences,
    );
  });

  it('preserves a valid boolean opt-in', () => {
    expect(normalizePrivacyPreferences({ analyticsOptIn: true }).analyticsOptIn).toBe(true);
    expect(normalizePrivacyPreferences({ analyticsOptIn: false }).analyticsOptIn).toBe(false);
  });

  it('toggles and selects the analytics opt-in', () => {
    usePrivacyStore.setState({ preferences: { ...defaultPrivacyPreferences } });
    expect(selectAnalyticsOptIn(usePrivacyStore.getState())).toBe(false);
    usePrivacyStore.getState().setAnalyticsOptIn(true);
    expect(selectAnalyticsOptIn(usePrivacyStore.getState())).toBe(true);
  });
});
