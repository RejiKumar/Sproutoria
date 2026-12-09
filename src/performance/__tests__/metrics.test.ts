import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';

import {
  createPerformanceMetricsEngine,
  getPerformanceMetrics,
  isPerformanceMetricsEnabled,
  markInteractionsIdle,
  markStartup,
  recordFrame,
  setPerformanceMetricsEngineForTesting,
} from '@/performance/metrics';

describe('performance metrics', () => {
  const originalEnv = process.env.EXPO_PUBLIC_PERF_METRICS_ENABLED;

  beforeEach(() => {
    delete process.env.EXPO_PUBLIC_PERF_METRICS_ENABLED;
    setPerformanceMetricsEngineForTesting(null);
  });

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.EXPO_PUBLIC_PERF_METRICS_ENABLED;
    } else {
      process.env.EXPO_PUBLIC_PERF_METRICS_ENABLED = originalEnv;
    }
    setPerformanceMetricsEngineForTesting(null);
  });

  it('is a no-op by default', () => {
    expect(isPerformanceMetricsEnabled()).toBe(false);
    markStartup();
    markInteractionsIdle();
    recordFrame();
    expect(getPerformanceMetrics()).toBeNull();
  });

  it('records measured values under an injectable clock when enabled', () => {
    process.env.EXPO_PUBLIC_PERF_METRICS_ENABLED = 'true';
    setPerformanceMetricsEngineForTesting(null);

    let clock = 1000;
    setPerformanceMetricsEngineForTesting(createPerformanceMetricsEngine(() => clock));

    markStartup();
    clock = 1012;
    recordFrame();
    clock = 1024;
    markInteractionsIdle();

    const snapshot = getPerformanceMetrics();
    expect(snapshot).not.toBeNull();
    expect(snapshot?.startupAt).toBe(1000);
    expect(snapshot?.frameCount).toBe(1);
    expect(snapshot?.frames).toEqual([1012]);
    expect(snapshot?.firstIdleAt).toBe(1024);
  });

  it('caps the recorded frame window', () => {
    setPerformanceMetricsEngineForTesting(createPerformanceMetricsEngine(() => 0, 3));
    for (let i = 0; i < 10; i += 1) {
      recordFrame();
    }
    expect(getPerformanceMetrics()?.frameCount).toBe(3);
  });

  it('marks startup and idle only once', () => {
    let clock = 0;
    setPerformanceMetricsEngineForTesting(createPerformanceMetricsEngine(() => clock));
    markStartup();
    clock = 5;
    markStartup();
    markInteractionsIdle();
    markInteractionsIdle();
    expect(getPerformanceMetrics()?.startupAt).toBe(0);
    expect(getPerformanceMetrics()?.firstIdleAt).toBe(5);
  });

  it('records idle even without a startup mark for an active engine', () => {
    setPerformanceMetricsEngineForTesting(createPerformanceMetricsEngine(() => 7));
    markInteractionsIdle();
    expect(getPerformanceMetrics()?.firstIdleAt).toBeNull();
  });
});
