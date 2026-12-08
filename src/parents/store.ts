import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const ACTIVE_CHILD_STORAGE_KEY = 'wondersprout/active-child/v1';

interface ParentState {
  activeChildId: string | null;
  setActiveChild: (childId: string | null) => void;
}

/**
 * Which child is playing. Saved on the device: progress, streaks, review and the screen-time limit
 * all hang off this id, so forgetting it on restart would silently stop all four.
 */
export const useParentStore = create<ParentState>()(
  persist(
    (set) => ({
      activeChildId: null,
      setActiveChild: (childId) => set({ activeChildId: childId }),
    }),
    {
      name: ACTIVE_CHILD_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ activeChildId: state.activeChildId }),
      merge: (persisted, current) => {
        const saved = (persisted as { activeChildId?: unknown } | undefined)?.activeChildId;
        return { ...current, activeChildId: typeof saved === 'string' ? saved : null };
      },
    },
  ),
);

export function selectActiveChildId(state: ParentState): string | null {
  return state.activeChildId;
}
