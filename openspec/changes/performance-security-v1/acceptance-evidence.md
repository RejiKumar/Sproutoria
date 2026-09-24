## Acceptance Evidence — performance-security-v1

Cross-check of every scenario in the `performance-security` spec against the implemented code, plus
gate results.

### `performance-security` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Performance budgets — typed invariants + pure `evaluatePerformanceBudgets(metrics)` returning deterministic violations | `src/performance/budgets.ts`: `PERFORMANCE_BUDGETS` (interactionResponseMs 5000, frameBudgetMs 16.7, coldStartMs 5000, maxFirestoreOpsPerSyncRun 100) and pure evaluator. Tests: `src/performance/__tests__/budgets.test.ts`. |
| — A clean metric set passes | `budgets.test.ts` (`passes a clean set of measurements`). |
| — A violating metric is reported | `budgets.test.ts` (named violations for cold-start, frame-cadence at the worst interval, interaction-response, firestore ops-per-run; undefined/NaN/empty handled). |
| Inert, env-gated metrics seam — `markStartup`/`recordFrame`/`markInteractionsIdle`/read, injectable clock, no-op unless `EXPO_PUBLIC_PERF_METRICS_ENABLED=true`, no network, called at root mount | `src/performance/metrics.ts`: engine + module-level active engine gated on the env flag + `setPerformanceMetricsEngineForTesting`. `app/_layout.tsx` calls `markStartup()` and defers `markInteractionsIdle()` at mount (guarded no-op while disabled). `EXPO_PUBLIC_PERF_METRICS_ENABLED=false` documented in `.env.example`. Tests: `src/performance/__tests__/metrics.test.ts`. |
| — Metrics stay inert by default | `metrics.test.ts` (`is a no-op by default`: no snapshot, no recording). |
| — Metrics record when enabled | `metrics.test.ts` (recorded values under a fake clock, once-only startup/idle marks, capped frame window). |
| Idle deferral — `deferUntilIdle(task, { timeoutMs })` runs after interactions with a timeout fallback, injectable scheduler, at most one pending task | `src/performance/defer.ts`: `deferUntilIdle` + `setDeferSchedulerForTesting` + `resetDeferForTesting`; used by `app/_layout.tsx` for the first-idle metric record. Tests: `src/performance/__tests__/defer.test.ts`. |
| — Work runs after interactions | `defer.test.ts` (`runs the task exactly once when interactions settle first`). |
| — Fallback timeout fires | `defer.test.ts` (timeout task fires when interactions never settle; race protected). |
| Deterministic retry backoff — `backoffDelay(attempt, {baseMs, capMs})` exponential, capped, jitter-free; coordinator applies it when spacing retried outbox ops, with injection points so defaults are unchanged | `src/sync/backoff.ts`: pure exponential `2^(attempt-1)` capped at capMs. `src/sync/coordinator.ts`: `SyncCoordinatorOptions { backoffDelay, now }`; retryGate map gates re-attempts until the backoff window passes (deterministic, no timers), pruned each run; `drain` skip path does not touch the network or attempt count. Tests: `src/sync/__tests__/backoff.test.ts` + coordinator tests below. |
| — Backoff grows and caps | `backoff.test.ts` (monotone growth, cap respected, stable across runs, degenerate/overflow inputs). |
| — Coordinator spaces retries by attempt | `src/sync/__tests__/coordinator.test.ts` (`spaces retried drains per the backoff schedule` with injected clock/backoff: second immediate run makes no network attempt; advancing the clock re-attempts). |
| Existing failure handling still holds — op counts an attempt, conflicts per policy, same `synced/retried/dropped` shape | `coordinator.test.ts` — the pre-existing ceiling test is preserved by injecting a zero backoff for the tight loop: `retries offline failures and drops only after the attempt ceiling` (5 attempts then drop) and `drops child.upsert immediately on a conflict refusal` still pass; success-path tests unchanged. |
| Automated security audit — `npm run security:check` scans the tracked tree for committed secrets, exits non-zero on findings, deterministic and offline; `.env.example` + roadmap dirs allowlisted | `scripts/security-audit.mjs` (+`npm run security:check` in `package.json`): scans tracked + untracked-not-ignored files for private-key blocks, service-account JSON/filenames, keystores, EAS/Expo/Apple tokens (excluding `${{ secrets.X }}` references and placeholders), GitHub/Slack/AWS tokens, populated Firebase/Google placeholders; binary/oversized files skipped; `.env.example` and the audit script itself allowlisted. |
| — A clean tree passes | `npm run security:check` → exit 0, `security:check OK`. |
| — A sentinel secret is flagged | Verified manually: a `sentinel-test.json` with a service-account + private key block was flagged (2 findings, non-zero exit); removed afterwards — clean again. GitHub Actions `${{ secrets.X }}` references are correctly NOT flagged. |

### Design constraints honoured

- Zero new runtime/build deps, zero network, zero cost — every module is pure or inert; the metrics
  seam records only in-memory values while enabled.
- Startup stays network-free; the only new wiring is the env-guarded `markStartup()` + first-idle
  defer at root mount.
- Backoff is deterministic (jitter-free) and bounded; never touches the success path.
- Credential enforcement is mechanical: `security:check` is CI-consumable for the release stage.

### Device profiling (release-stage activity, cannot run here)

The budgets table is the acceptance contract for low/mid-range Android profiling, which requires a
device run (`npx expo run:android` + React Native profiler / Android Studio profiler): with
`EXPO_PUBLIC_PERF_METRICS_ENABLED=true`, cold start and first-idle marks are collected in-app;
device-side FPS timings and memory traces are compared against `PERFORMANCE_BUDGETS` and recorded in
the release-stage evidence (README Stage 19 section documents the procedure).

### Gates

| Gate | Result |
| ---- | ------ |
| `npm run typecheck` | pass |
| `npm run lint` | pass (0 problems) |
| `npm run format:check` | pass |
| `npm test` | 88 suites / 484 tests pass (incl. 21 new Stage 19 tests: budgets, metrics, defer, backoff, coordinator spacing) |
| `npx expo-doctor` | 21/21 checks pass |
| `npm run validate:env -- qa` | OK (label=qa) |
| `npm run security:check` | OK (clean tree); sentinel flag verified |
| `npx openspec validate performance-security-v1 --type change` | pass |
| New runtime deps / services | none |
| Cost guardrails | unchanged — Firebase retries now back off deterministically (lower request amplification), Spark free tier, no paid services |
| Domain layering | `src/performance/*` + `src/sync/backoff.ts` are self-contained; the only cross-surface touch is the guarded root-layout startup mark and the coordinator retry spacing |