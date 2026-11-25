import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useControlsStore } from '@/controls/store';
import { selectActiveChildId, useParentStore } from '@/parents';

const TICK_SECONDS = 15;

/**
 * Counts foreground time against the active child. It only ticks while the app is in the
 * foreground, and only when a parent has set a limit (no timer runs for a child with no limit).
 */
export function useScreenTimeTracker(): void {
  const childId = useParentStore(selectActiveChildId);
  const limited = useControlsStore(
    (state) => (childId ? state.controlsByChild[childId]?.dailyLimitMinutes : null) != null,
  );

  useEffect(() => {
    if (!childId || !limited) {
      return;
    }
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {
        useControlsStore.getState().addUsage(childId, TICK_SECONDS);
      }
    }, TICK_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [childId, limited]);
}
