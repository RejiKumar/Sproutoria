import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const PREREADER_STORAGE_KEY = 'wondersprout/prereader/v1';

export interface PreReaderStore {
  /** Picture-and-voice mode: pictures on options, hear-then-choose, questions always read aloud. */
  enabled: boolean;
  setEnabled: (value: boolean) => void;
}

export const usePreReaderStore = create<PreReaderStore>()(
  persist((set) => ({ enabled: false, setEnabled: (value) => set({ enabled: value }) }), {
    name: PREREADER_STORAGE_KEY,
    storage: createJSONStorage(() => AsyncStorage),
    partialize: (state) => ({ enabled: state.enabled }),
    merge: (persisted, current) => ({
      ...current,
      enabled: (persisted as { enabled?: unknown } | undefined)?.enabled === true,
    }),
  }),
);
