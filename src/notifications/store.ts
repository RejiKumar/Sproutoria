import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  defaultNotificationPreferences,
  normalizePreferences,
  type NotificationPreferences,
} from '@/notifications/preferences';

export interface NotificationStore {
  preferences: NotificationPreferences;
  setEnabled: (enabled: boolean) => void;
  setWeeklySummaryDay: (day: number) => void;
  setWeeklySummaryTime: (time: string) => void;
}

export const NOTIFICATIONS_STORAGE_KEY = 'wondersprout/notifications/v1';

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set) => ({
      preferences: { ...defaultNotificationPreferences },
      setEnabled: (enabled) => {
        set((state) => ({ preferences: { ...state.preferences, enabled } }));
      },
      setWeeklySummaryDay: (weeklySummaryDay) => {
        set((state) => ({ preferences: { ...state.preferences, weeklySummaryDay } }));
      },
      setWeeklySummaryTime: (weeklySummaryTime) => {
        set((state) => ({ preferences: { ...state.preferences, weeklySummaryTime } }));
      },
    }),
    {
      name: NOTIFICATIONS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ preferences: state.preferences }),
      merge: (persisted, current) => {
        const persistedPreferences =
          (persisted as { preferences?: unknown } | undefined)?.preferences ?? null;
        return {
          ...current,
          preferences: normalizePreferences(persistedPreferences),
        };
      },
    },
  ),
);

export function selectNotificationPreferences(state: NotificationStore): NotificationPreferences {
  return state.preferences;
}
