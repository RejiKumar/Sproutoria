# Proposal: performance-security-v1

## Why

Stage 19 owns low/mid-range Android performance (startup, animation FPS, memory, Firebase usage) and
security hardening. Live device profiling (FPS charts, memory pressure, cold-start traces on a
low-end handset) requires an emulator/device run that cannot be performed in this environment, so —
mirroring the inert-seam pattern of Stages 16–18 — this stage ships what is honestly implementable
and testable here: measurable performance budgets, an inert metrics collector wired to cold start,
an idle-deferral utility, a deterministic (capped, exponential) retry backoff for Firebase writes so
a flaky network can never amplify server cost, and an automated security audit (`security:check`)
that fails CI whenever credentials, keystores, service-account JSON, or EAS tokens would be
committed. The device-level FPS/memory validation procedure is documented as a release activity in
README + acceptance evidence.

## What Changes

- **Performance budgets** (`src/performance/budgets.ts`): typed budget invariants (interaction < 5s,
  frame budget ≈ 16.7ms for 60fps, cold start < 5s low-end reference, bounded Firestore ops per
  run) with a pure `evaluatePerformanceBudgets(metrics)` that returns deterministic violations.
- **Inert metrics collector** (`src/performance/metrics.ts`): an `PerformanceMetrics` sink
  (`markStartup`, `recordFrame`, `markInteractionsIdle`) that is a no-op unless
  `EXPO_PUBLIC_PERF_METRICS_ENABLED=true` (documented, default false) and never touches the network.
  `markStartup()` is wired into `app/_layout.tsx` at mount (guarded: no cost, no effect when
  disabled). Real FPS/memory sampling joins the credentialed release.
- **Idle deferral utility** (`src/performance/defer.ts`): `deferUntilIdle(task, { timeoutMs })`
  schedules non-essential work on `InteractionManager.runAfterInteractions` with a timeout fallback
  and an injectable seam for tests; used to move the first-idle metric record off the interaction
  path.
- **Retry backoff for cloud writes** (`src/sync/backoff.ts`): pure
  `backoffDelay(attempt, { baseMs, capMs })` — capped, deterministic exponential backoff (no jitter,
  so tests are stable) — adopted by `SyncCoordinator.drain` so retried outbox operations are spaced
  by attempt count, bounding Firestore load under flaky connectivity.
- **Automated security audit** (`scripts/security-audit.mjs` + `npm run security:check`): scans the
  working tree for committed secrets (private key blocks, `.jks`/`.keystore`,
  `service-account*.json`, `*.env` with production-looking values, EAS tokens, API-key placeholders
  that are actually populated). Deterministic, CI-consumable, offline.
- **Docs/config**: `.env.example` documents `EXPO_PUBLIC_PERF_METRICS_ENABLED=false`; README gains a
  Stage 19 section incl. the device profiling procedure; OpenSpec artifacts + acceptance evidence.

## Capabilities

### New Capabilities

- `performance`: budget invariants, inert metrics seam keyed from an env flag, idle-deferral
  utility, deterministic retry backoff, and the cold-start `markStartup` wiring.
- `security`: automated secret/credential audit (`npm run security:check`) enforcing the repo's
  "never commit secrets" rule in CI; least-privilege rules source carried forward from Stage 18.

### Modified Capabilities

- `sync`: `SyncCoordinator` retry path now spaces re-attempts with capped exponential backoff
  (behavior-neutral in the success case; deterministic under failure).

## Impact

- **New source**: `src/performance/` (budgets, metrics, defer + tests), `src/sync/backoff.ts`
  (+ tests), `scripts/security-audit.mjs`.
- **Modified source**: `src/sync/coordinator.ts` (backoff on drain retry, injectable delay/backoff
  for tests), `app/_layout.tsx` (`markStartup()` + first-idle record via `deferUntilIdle`),
  `package.json` (`security:check` script), `.env.example`, `README.md`.
- **APIs**: gameplay/play unchanged. Metrics are opt-in and inert; budgets/backoff are pure and
  backward compatible.
- **Dependencies**: none added (no profiling SDK, no new backend).
- **Tests**: budgets (evaluation matrix), metrics (inert by default + env key + response to sink),
  defer (schedules on interactions, timeout fallback, seam), backoff (deterministic cap/floor,
  monotonic growth, cap-at-max), sync coordinator (retry spacing uses backoff without regressing
  existing drain semantics), security-audit script (positive clean pass + flagged sentinel file).
- **Out of scope (later stages)**: polish/accessibility (20), release/CI (21), the actual on-device
  FPS/memory benchmark run and native profiling instrumentation.

## Dependencies

12-offline-sync-v1 (the outbox/sync surface backoff protects), 17-notifications-v1 +
18-analytics-safety-v1 (the inert-seam + env-flag + `.env.example` documentation pattern this stage
follows), 13-animation-character-v1 (the interaction-path assumptions the budgets encode).