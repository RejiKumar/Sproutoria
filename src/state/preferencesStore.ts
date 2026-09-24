import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { emptyPreferences, normalizePreferences, type ChildPreferences } from '@/child';

export interface PreferencesStore {
  preferencesByChild: Record<string, ChildPreferences>;
  setSelectedWorld: (childId: string, worldId: string | null) => void;
}

function normalizeByChild(value: unknown): Record<string, ChildPreferences> {
  if (!value || typeof value !== 'object') {
    return {};
  }
  const map = (value as { preferencesByChild?: unknown }).preferencesByChild;
  if (!map || typeof map !== 'object' || Array.isArray(map)) {
    return {};
  }
  const preferencesByChild: Record<string, ChildPreferences> = {};
  for (const [childId, preferences] of Object.entries(map)) {
    preferencesByChild[childId] = normalizePreferences(preferences);
  }
  return preferencesByChild;
}

export const STORAGE_KEY = 'wondersprout/preferences/v1';

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      preferencesByChild: {},
      setSelectedWorld: (childId, worldId) => {
        set((state) => ({
          preferencesByChild: {
            ...state.preferencesByChild,
            [childId]: { selectedWorldId: worldId },
          },
        }));
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ preferencesByChild: state.preferencesByChild }),
      merge: (persisted, current) => ({
        ...current,
        preferencesByChild: normalizeByChild(persisted),
      }),
    },
  ),
);

export function selectPreferences(
  state: PreferencesStore,
  childId: string | null,
): ChildPreferences {
  return childId ? (state.preferencesByChild[childId] ?? emptyPreferences()) : emptyPreferences();
}

export function selectSelectedWorldId(
  state: PreferencesStore,
  childId: string | null,
): string | null {
  return selectPreferences(state, childId).selectedWorldId;
}
