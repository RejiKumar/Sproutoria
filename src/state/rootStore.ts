import { create } from 'zustand';

export interface RootState {
  bootedAt: number | null;
  markBooted: () => void;
}

export const useRootStore = create<RootState>((set) => ({
  bootedAt: null,
  markBooted: () => set({ bootedAt: Date.now() }),
}));
