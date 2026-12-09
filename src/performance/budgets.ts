export const PERFORMANCE_BUDGETS = {
  interactionResponseMs: 5000,
  frameBudgetMs: 16.7,
  coldStartMs: 5000,
  maxFirestoreOpsPerSyncRun: 100,
} as const;

export interface PerformanceMeasurements {
  coldStartMs?: number;
  interactionResponseMs?: number;
  frameIntervalsMs?: number[];
  firestoreOpsPerRun?: number;
}

export type BudgetViolationKey =
  'cold-start' | 'frame-cadence' | 'interaction-response' | 'firestore-ops-per-run';

export interface BudgetViolation {
  budget: BudgetViolationKey;
  measuredMs?: number;
  measuredOps?: number;
  budgetMs?: number;
  budgetOps?: number;
}

export function evaluatePerformanceBudgets(
  measurements: PerformanceMeasurements,
): BudgetViolation[] {
  const violations: BudgetViolation[] = [];

  if (
    measurements.coldStartMs !== undefined &&
    measurements.coldStartMs > PERFORMANCE_BUDGETS.coldStartMs
  ) {
    violations.push({
      budget: 'cold-start',
      measuredMs: measurements.coldStartMs,
      budgetMs: PERFORMANCE_BUDGETS.coldStartMs,
    });
  }

  if (
    measurements.interactionResponseMs !== undefined &&
    measurements.interactionResponseMs > PERFORMANCE_BUDGETS.interactionResponseMs
  ) {
    violations.push({
      budget: 'interaction-response',
      measuredMs: measurements.interactionResponseMs,
      budgetMs: PERFORMANCE_BUDGETS.interactionResponseMs,
    });
  }

  const frames = measurements.frameIntervalsMs ?? [];
  if (frames.some((interval) => interval > PERFORMANCE_BUDGETS.frameBudgetMs)) {
    violations.push({
      budget: 'frame-cadence',
      measuredMs: Math.max(...frames),
      budgetMs: PERFORMANCE_BUDGETS.frameBudgetMs,
    });
  }

  if (
    measurements.firestoreOpsPerRun !== undefined &&
    measurements.firestoreOpsPerRun > PERFORMANCE_BUDGETS.maxFirestoreOpsPerSyncRun
  ) {
    violations.push({
      budget: 'firestore-ops-per-run',
      measuredOps: measurements.firestoreOpsPerRun,
      budgetOps: PERFORMANCE_BUDGETS.maxFirestoreOpsPerSyncRun,
    });
  }

  return violations;
}
