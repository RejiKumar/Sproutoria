import { describe, expect, it } from '@jest/globals';

import { evaluatePerformanceBudgets, PERFORMANCE_BUDGETS } from '@/performance/budgets';

describe('evaluatePerformanceBudgets', () => {
  it('passes a clean set of measurements', () => {
    expect(
      evaluatePerformanceBudgets({
        coldStartMs: 1200,
        interactionResponseMs: 400,
        frameIntervalsMs: [16.7, 12, 10],
        firestoreOpsPerRun: 12,
      }),
    ).toEqual([]);
  });

  it('reports a cold-start violation with measured + budget values', () => {
    const violations = evaluatePerformanceBudgets({ coldStartMs: 7200 });
    expect(violations).toEqual([
      { budget: 'cold-start', measuredMs: 7200, budgetMs: PERFORMANCE_BUDGETS.coldStartMs },
    ]);
  });

  it('reports frame-cadence violations at the worst observed interval', () => {
    const violations = evaluatePerformanceBudgets({ frameIntervalsMs: [10, 90, 16.6] });
    expect(violations).toEqual([
      { budget: 'frame-cadence', measuredMs: 90, budgetMs: PERFORMANCE_BUDGETS.frameBudgetMs },
    ]);
  });

  it('reports an interaction-response violation', () => {
    const violations = evaluatePerformanceBudgets({ interactionResponseMs: 5300 });
    expect(violations).toEqual([
      {
        budget: 'interaction-response',
        measuredMs: 5300,
        budgetMs: PERFORMANCE_BUDGETS.interactionResponseMs,
      },
    ]);
  });

  it('reports a Firestore ops-per-run violation', () => {
    const violations = evaluatePerformanceBudgets({ firestoreOpsPerRun: 101 });
    expect(violations).toEqual([
      {
        budget: 'firestore-ops-per-run',
        measuredOps: 101,
        budgetOps: PERFORMANCE_BUDGETS.maxFirestoreOpsPerSyncRun,
      },
    ]);
  });

  it('handles undefined and degenerate inputs without throwing', () => {
    expect(evaluatePerformanceBudgets({})).toEqual([]);
    expect(evaluatePerformanceBudgets({ coldStartMs: NaN })).toEqual([]);
    expect(evaluatePerformanceBudgets({ frameIntervalsMs: [] })).toEqual([]);
  });
});
