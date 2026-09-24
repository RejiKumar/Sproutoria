import { create } from 'zustand';

import { isOfflineError } from '@/parents/errors';

interface OfflineState {
  offline: boolean;
}

const useOfflineStore = create<OfflineState>()(() => ({ offline: false }));

/**
 * Drives the in-app offline indicator. WonderSprout does not use a live network
 * probe: connectivity is derived from the background sync layer. A failed cloud
 * sync/pull with an offline-style error marks the parent area offline, and every
 * subsequent successful sync/pull flips it back online. Local SQLite reads never
 * affect the indicator because they succeed offline by design.
 */
export function reportConnectivityFailure(error: unknown): void {
  if (isOfflineError(error)) {
    useOfflineStore.setState({ offline: true });
  }
}

export function reportConnectivitySuccess(): void {
  useOfflineStore.setState({ offline: false });
}

export function useOffline(): boolean {
  return useOfflineStore((state) => state.offline);
}

/** Non-hook accessor for tests and non-React callers. */
export function isOffline(): boolean {
  return useOfflineStore.getState().offline;
}
