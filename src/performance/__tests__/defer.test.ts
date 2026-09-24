import { afterEach, describe, expect, it, jest } from '@jest/globals';

import {
  deferUntilIdle,
  resetDeferForTesting,
  setDeferSchedulerForTesting,
  type DeferScheduler,
} from '@/performance/defer';

function captureScheduler() {
  const interactions: (() => void)[] = [];
  const timeouts: (() => void)[] = [];
  const scheduler: DeferScheduler = {
    runAfterInteractions(task) {
      interactions.push(task);
    },
    schedule(task) {
      timeouts.push(task);
    },
  };
  return { scheduler, interactions, timeouts };
}

describe('deferUntilIdle', () => {
  afterEach(() => {
    resetDeferForTesting();
    setDeferSchedulerForTesting(null);
    jest.clearAllMocks();
  });

  it('runs the task exactly once when interactions settle first', () => {
    const { scheduler, interactions } = captureScheduler();
    setDeferSchedulerForTesting(scheduler);
    const task = jest.fn();
    deferUntilIdle(task);
    interactions.pop()?.();
    expect(task).toHaveBeenCalledTimes(1);
    interactions.pop()?.();
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('falls back to the timeout task when interactions never settle', () => {
    const { scheduler, timeouts } = captureScheduler();
    setDeferSchedulerForTesting(scheduler);
    const task = jest.fn();
    deferUntilIdle(task, { timeoutMs: 500 });
    timeouts.pop()?.();
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('runs once when the timeout wins the race with a later idle', () => {
    const { scheduler, interactions, timeouts } = captureScheduler();
    setDeferSchedulerForTesting(scheduler);
    const task = jest.fn();
    deferUntilIdle(task);
    timeouts.pop()?.();
    expect(task).toHaveBeenCalledTimes(1);
    interactions.pop()?.();
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('guarantees at most one pending task at a time', () => {
    const { scheduler, interactions } = captureScheduler();
    setDeferSchedulerForTesting(scheduler);
    const first = jest.fn();
    const second = jest.fn();
    deferUntilIdle(first);
    deferUntilIdle(second);
    expect(interactions).toHaveLength(1);
    interactions.pop()?.();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    deferUntilIdle(second);
    expect(interactions).toHaveLength(1);
  });
});
