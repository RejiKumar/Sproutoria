import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface PrivacyPreferences {
  analyticsOptIn: boolean;
}

export const defaultPrivacyPreferences: PrivacyPreferences = { analyticsOptIn: false };

export const PRIVACY_STORAGE_KEY = 'wondersprout/privacy/v1';

export interface PrivacyStore {
  preferences: PrivacyPreferences;
  setAnalyticsOptIn: (enabled: boolean) => void;
}

export function normalizePrivacyPreferences(value: unknown): PrivacyPreferences {
  const base: PrivacyPreferences = { ...defaultPrivacyPreferences };
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return base;
  }
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.analyticsOptIn === 'boolean') {
    base.analyticsOptIn = candidate.analyticsOptIn;
  }
  return base;
}

export const usePrivacyStore = create<PrivacyStore>()(
  persist(
    (set) => ({
      preferences: { ...defaultPrivacyPreferences },
      setAnalyticsOptIn: (analyticsOptIn) => {
        set((state) => ({ preferences: { ...state.preferences, analyticsOptIn } }));
      },
    }),
    {
      name: PRIVACY_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ preferences: state.preferences }),
      merge: (persisted, current) => {
        const persistedPreferences = (persisted as { preferences?: unknown } | undefined)
          ?.preferences;
        return {
          ...current,
          preferences: normalizePrivacyPreferences(persistedPreferences),
        };
      },
    },
  ),
);

export function selectAnalyticsOptIn(state: PrivacyStore): boolean {
  return state.preferences.analyticsOptIn;
}
