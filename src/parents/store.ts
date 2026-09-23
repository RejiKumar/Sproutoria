import { create } from 'zustand';

interface ParentState {
  activeChildId: string | null;
  setActiveChild: (childId: string | null) => void;
}

export const useParentStore = create<ParentState>((set) => ({
  activeChildId: null,
  setActiveChild: (childId) => set({ activeChildId: childId }),
}));

export function selectActiveChildId(state: ParentState): string | null {
  return state.activeChildId;
}
