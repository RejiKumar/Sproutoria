# Design: performance-security-v1

## Decision 1 — Performance is expressed as measurable, pure budgets

Device FPS/memory/thermal profiling needs an Android device run that this environment cannot
perform, so Stage 19 defines the performance contract as code that can be tested and kept: a typed
budget table in `src/performance/budgets.ts` (interaction response < 5s, frame cadence ≈ 16.7ms at
60fps, cold start < 5s low-end reference, bounded Firestore ops per run) and a pure
`evaluatePerformanceBudgets(metrics)` returning deterministic violations. Accepting a budget is a
code-level invariant (`budget-accepted` per commit); real measurements validate it on a low-end
device during the release stage, following the documented procedure.

## Decision 2 — Metrics are an inert, env-gated seam (no profiling SDK)

`src/performance/metrics.ts` exposes a small `PerformanceMetrics` sink (`markStartup`,
`recordFrame`, `markInteractionsIdle`, `getPerformanceMetrics`). The active sink is a no-op unless
`EXPO_PUBLIC_PERF_METRICS_ENABLED=true` (documented in `.env.example`, default false), has an
injectable clock for deterministic tests, and never performs network I/O. `markStartup()` is wired
into `app/_layout.tsx` at mount and the first-idle record is scheduled through the defer utility —
zero cost and zero effect while disabled. Real FPS/memory sampling (React Native's own profiler or a
native tracer) is deferred to the credentialed release; the seam documents where it plugs in.

## Decision 3 — Non-essential work defers to idle

`src/performance/defer.ts` provides `deferUntilIdle(task, { timeoutMs })`: it runs the task on
`InteractionManager.runAfterInteractions` and falls back to `setTimeout` when interactions never
reach idle within `timeoutMs` (default 1000ms), keeping a single in-flight guarantee. The
`InteractionManager` binding is injectable (`setDeferSchedulerForTesting`), so tests are
deterministic and never depend on real idle timings. Stage 19 uses it only to record the first-idle
metric; the release stage can adopt it for other non-essential work.

## Decision 4 — Retry backoff is deterministic and capped (Firebase cost guardrail)

The SyncCoordinator already coalesces queueing, yields between drains, and bounds outbox attempts
(`MAX_OUTBOX_ATTEMPTS`). Stage 19 adds a pure `backoffDelay(attempt, { baseMs, capMs })` in
`src/sync/backoff.ts` — exponential, capped, and deliberately jitter-free so tests are exact — and
applies it in `drain`: a retried op records the delay for the next attempt instead of re-trying
immediately. The coordinator takes optional `{ backoffDelay }` + `{ sleep }` injection points
(defaults unchanged) so existing coordinator tests pass without timers and new tests assert the
backoff wiring. This bounds Firestore request amplification under flaky connectivity at zero cost.

## Decision 5 — Secrets are machine-enforced before they reach CI

`scripts/security-audit.mjs` (exposed as `npm run security:check`) scans the tracked working tree
for committed secrets: private-key blocks, `.jks`/`.keystore`/`.p12`, `service-account*.json`,
EAS/token patterns (`EAS_TOKEN`, `eas-cli`-style secrets), populated API-key placeholders, and
production-looking `.env` values. It is deterministic, offline, and CI-consumable (exit non-zero
when findings exist) so the release stage (21) can gate workflows on it. `.env.example` and the
roadmap dirs are allowlisted. This enforces the repo's standing rule that secrets never enter the
repository.

## Consequences

- **Positive**: the performance/security intent of Stage 19 is expressed as deterministic,
  unit-tested logic plus a CI gate; Firebase retries stop amplifying cost; the repo enforces
  "no secrets in the tree" mechanically.
- **Negative**: real on-device profiling numbers can only be accepted in the release stage device
  pass (documented procedure, not skipped — just deferred to where a device exists); jitter-free
  backoff may synchronize retries across clients (acceptable for a single-device app; revisitable
  in release).
- **Neutral**: budgets/metrics/backoff/audit add no runtime or build-time dependencies and no
  network; startup wiring is a guarded no-op while disabled.