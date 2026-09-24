export interface PerformanceMetricsSnapshot {
  startupAt: number | null;
  firstIdleAt: number | null;
  frameCount: number;
  frames: number[];
  maxFrames: number;
}

const DEFAULT_MAX_FRAMES = 120;

export interface PerformanceMetricsEngine {
  markStartup(): void;
  markInteractionsIdle(): void;
  recordFrame(atMs?: number): void;
  getSnapshot(): PerformanceMetricsSnapshot;
}

export function createPerformanceMetricsEngine(
  now: () => number,
  maxFrames: number = DEFAULT_MAX_FRAMES,
): PerformanceMetricsEngine {
  let startupAt: number | null = null;
  let firstIdleAt: number | null = null;
  const frames: number[] = [];

  return {
    markStartup() {
      if (startupAt === null) {
        startupAt = now();
      }
    },
    markInteractionsIdle() {
      if (firstIdleAt === null && startupAt !== null) {
        firstIdleAt = now();
      }
    },
    recordFrame(atMs?: number) {
      if (frames.length >= maxFrames) {
        return;
      }
      frames.push(atMs ?? now());
    },
    getSnapshot() {
      return { startupAt, firstIdleAt, frameCount: frames.length, frames: [...frames], maxFrames };
    },
  };
}

export function isPerformanceMetricsEnabled(): boolean {
  return process.env.EXPO_PUBLIC_PERF_METRICS_ENABLED === 'true';
}

let activeEngine: PerformanceMetricsEngine | null = isPerformanceMetricsEnabled()
  ? createPerformanceMetricsEngine(() => Date.now())
  : null;

export function getPerformanceMetrics(): PerformanceMetricsSnapshot | null {
  return activeEngine ? activeEngine.getSnapshot() : null;
}

export function markStartup(): void {
  activeEngine?.markStartup();
}

export function markInteractionsIdle(): void {
  activeEngine?.markInteractionsIdle();
}

export function recordFrame(): void {
  activeEngine?.recordFrame();
}

export function setPerformanceMetricsEngineForTesting(
  engine: PerformanceMetricsEngine | null,
): void {
  activeEngine =
    engine ??
    (isPerformanceMetricsEnabled() ? createPerformanceMetricsEngine(() => Date.now()) : null);
}
