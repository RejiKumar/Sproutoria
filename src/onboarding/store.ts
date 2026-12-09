import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const ONBOARDING_STORAGE_KEY = 'wondersprout/onboarding/v1';

export interface OnboardingStore {
  /** True once storage has been read, so the app never flashes the intro to a returning child. */
  hydrated: boolean;
  completed: boolean;
  complete: () => void;
  replay: () => void;
}

/**
 * Device-level, not per child: it records only that the intro was seen. No child data, no network.
 */
export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set) => ({
      hydrated: false,
      completed: false,
      complete: () => set({ completed: true }),
      replay: () => set({ completed: false }),
    }),
    {
      name: ONBOARDING_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ completed: state.completed }),
      merge: (persisted, current) => ({
        ...current,
        completed: (persisted as { completed?: unknown } | undefined)?.completed === true,
      }),
      onRehydrateStorage: () => () => {
        useOnboardingStore.setState({ hydrated: true });
      },
    },
  ),
);
