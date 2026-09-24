## Stage 19: performance-security-v1

## 1. Performance budgets

- [x] 1.1 `src/performance/budgets.ts`: typed budget invariants (interaction < 5000ms, frame ≈ 16.7ms,
  cold start < 5000ms, bounded Firestore ops per run) + pure `evaluatePerformanceBudgets(metrics)`
- [x] 1.2 `src/performance/__tests__/budgets.test.ts` (clean pass, named violations for cold-start /
  frame / op-cap breaches, non-negative/degenerate inputs)

## 2. Inert metrics seam

- [x] 2.1 `src/performance/metrics.ts`: `markStartup`, `recordFrame`, `markInteractionsIdle`,
  `getPerformanceMetrics`, injectable clock, no-op unless `EXPO_PUBLIC_PERF_METRICS_ENABLED=true`,
  no network
- [x] 2.2 `src/performance/__tests__/metrics.test.ts` (inert default, env key, recorded values under
  fake clock, frame cap behavior)
- [x] 2.3 Wire `markStartup()` + first-idle record into `app/_layout.tsx` (guarded, zero effect when
  disabled)

## 3. Idle deferral

- [x] 3.1 `src/performance/defer.ts`: `deferUntilIdle(task, { timeoutMs })` via injectable scheduler
  seam + timeout fallback, at most one pending task
- [x] 3.2 `src/performance/__tests__/defer.test.ts` (runs after interactions, fallback on timeout,
  single-flight, seam reset)

## 4. Deterministic retry backoff

- [x] 4.1 `src/sync/backoff.ts`: pure `backoffDelay(attempt, { baseMs, capMs })` (2^attempt, capped,
  jitter-free)
- [x] 4.2 `src/sync/__tests__/backoff.test.ts` (monotone growth, cap respected, stable across runs,
  degenerate inputs)
- [x] 4.3 `src/sync/coordinator.ts`: apply backoff when spacing retried drains via injectable
  `backoffDelay`/`sleep` options (defaults unchanged; existing coordinator tests unchanged)
- [x] 4.4 New coordinator test: failed drain is spaced per backoff; success path unchanged

## 5. Security audit

- [x] 5.1 `scripts/security-audit.mjs` + `npm run security:check`: scans tracked tree for private-key
  blocks, keystores, service-account JSON, EAS/token patterns, populated env placeholders; exits
  non-zero on findings; allowlist `.env.example`, roadmap dirs, `openspec`
- [x] 5.2 Verify script: clean tree passes; sentinel secret file is flagged with its path

## 6. Gates + evidence

- [x] 6.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`,
  `npm run validate:env -- qa`, `npm run security:check` — all green
- [x] 6.2 `npx openspec validate performance-security-v1 --type change` passes; `acceptance-evidence.md`
  cross-checks every spec scenario
- [x] 6.3 `.env.example` documents `EXPO_PUBLIC_PERF_METRICS_ENABLED=false`; README Stage 19 section
  incl. device profiling procedure; no new deps/services/network

## 7. Acceptance

- [x] 7.1 Confirm by test: budgets evaluate clean/violations; metrics inert by default + record when
  enabled; defer runs/falls back/single-flight; backoff deterministic + capped; coordinator retry
  spacing; security audit passes clean and flags sentinels
- [x] 7.2 Confirm git status contains only Stage 19 changes on `qa`; `prod` untouched