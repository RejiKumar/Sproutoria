import { InteractionManager } from 'react-native';

export interface DeferScheduler {
  runAfterInteractions(task: () => void): void;
  schedule(task: () => void, timeoutMs: number): void;
}

const DEFAULT_TIMEOUT_MS = 1000;

const defaultScheduler: DeferScheduler = {
  runAfterInteractions(task) {
    InteractionManager.runAfterInteractions(task);
  },
  schedule(task, timeoutMs) {
    setTimeout(task, timeoutMs);
  },
};

let activeScheduler: DeferScheduler = defaultScheduler;
let pendingCount = 0;

export function setDeferSchedulerForTesting(scheduler: DeferScheduler | null): void {
  activeScheduler = scheduler ?? defaultScheduler;
}

export function resetDeferForTesting(): void {
  pendingCount = 0;
}

/**
 * Runs a non-essential task after interactions settle (or by a timeout
 * fallback), guaranteeing at most one pending task across callers.
 */
export function deferUntilIdle(task: () => void, options: { timeoutMs?: number } = {}): void {
  if (pendingCount > 0) {
    return;
  }
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  pendingCount += 1;
  let finished = false;
  const finish = () => {
    if (finished) {
      return;
    }
    finished = true;
    pendingCount -= 1;
    task();
  };
  activeScheduler.runAfterInteractions(finish);
  activeScheduler.schedule(finish, timeoutMs);
}
