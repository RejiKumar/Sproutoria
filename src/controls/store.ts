import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  BONUS_MINUTES,
  defaultControls,
  normaliseControls,
  normaliseUsage,
  usageForDay,
  type ChildControls,
  type DayUsage,
} from '@/controls/rules';
import { dayKey } from '@/streak/rules';

export const CONTROLS_STORAGE_KEY = 'wondersprout/controls/v1';

export interface ControlsStore {
  controlsByChild: Record<string, ChildControls>;
  usageByChild: Record<string, DayUsage>;
  setDailyGoal: (childId: string, goal: number) => void;
  setDailyLimit: (childId: string, minutes: number | null) => void;
  addUsage: (childId: string, seconds: number, now?: Date) => void;
  grantBonus: (childId: string, minutes?: number, now?: Date) => void;
}

export const useControlsStore = create<ControlsStore>()(
  persist(
    (set) => ({
      controlsByChild: {},
      usageByChild: {},
      setDailyGoal: (childId, goal) =>
        set((state) => ({
          controlsByChild: {
            ...state.controlsByChild,
            [childId]: normaliseControls({
              ...(state.controlsByChild[childId] ?? defaultControls()),
              dailyGoal: goal,
            }),
          },
        })),
      setDailyLimit: (childId, minutes) =>
        set((state) => ({
          controlsByChild: {
            ...state.controlsByChild,
            [childId]: normaliseControls({
              ...(state.controlsByChild[childId] ?? defaultControls()),
              dailyLimitMinutes: minutes,
            }),
          },
        })),
      addUsage: (childId, seconds, now = new Date()) =>
        set((state) => {
          const usage = usageForDay(state.usageByChild[childId], dayKey(now));
          return {
            usageByChild: {
              ...state.usageByChild,
              [childId]: { ...usage, usedSeconds: usage.usedSeconds + Math.max(0, seconds) },
            },
          };
        }),
      grantBonus: (childId, minutes = BONUS_MINUTES, now = new Date()) =>
        set((state) => {
          const usage = usageForDay(state.usageByChild[childId], dayKey(now));
          return {
            usageByChild: {
              ...state.usageByChild,
              [childId]: { ...usage, bonusSeconds: usage.bonusSeconds + minutes * 60 },
            },
          };
        }),
    }),
    {
      name: CONTROLS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        controlsByChild: state.controlsByChild,
        usageByChild: state.usageByChild,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as {
          controlsByChild?: Record<string, unknown>;
          usageByChild?: Record<string, unknown>;
        };
        const controlsByChild: Record<string, ChildControls> = {};
        for (const [id, value] of Object.entries(p.controlsByChild ?? {})) {
          controlsByChild[id] = normaliseControls(value);
        }
        const usageByChild: Record<string, DayUsage> = {};
        for (const [id, value] of Object.entries(p.usageByChild ?? {})) {
          const usage = normaliseUsage(value);
          if (usage) {
            usageByChild[id] = usage;
          }
        }
        return { ...current, controlsByChild, usageByChild };
      },
    },
  ),
);

export function selectControls(state: ControlsStore, childId: string | null): ChildControls {
  return (childId && state.controlsByChild[childId]) || defaultControls();
}

export function dailyGoalFor(childId: string | null): number {
  return selectControls(useControlsStore.getState(), childId).dailyGoal;
}
