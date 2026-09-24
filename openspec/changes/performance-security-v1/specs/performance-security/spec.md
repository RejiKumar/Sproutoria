## Purpose

Stage 19 makes performance and security explicit, measurable, and machine-checked without new
dependencies, network, or cost: typed performance budgets with a pure evaluator, an inert
env-gated metrics seam wired to cold start, an idle-deferral utility, deterministic capped backoff
for cloud-write retries (Firebase cost guardrail), and an automated secret audit that fails CI
whenever credentials would be committed. On-device FPS/memory profiling is documented as a release
activity that requires an Android device run.

## ADDED Requirements

### Requirement: Performance budgets
A `budgets` module SHALL define typed invariant budgets (interaction response < 5000ms, frame cadence
≈ 16.7ms for 60fps, cold start < 5000ms low-end reference, bounded Firestore operations per sync
run) and `evaluatePerformanceBudgets(metrics)` SHALL be a pure function returning deterministic
violations. Accepting an evaluated budget change without a failing test SHALL be rejected by the
stage gates.

#### Scenario: A clean metric set passes
- **WHEN** interaction, frame, cold-start, and per-run op counts are within budget
- **THEN** the evaluation returns no violations

#### Scenario: A violating metric is reported
- **WHEN** cold start or a frame interval exceeds its invariant, or per-run Firestore ops exceed the
  cap
- **THEN** the evaluation returns a violation naming the budget and the measured value

### Requirement: Inert, env-gated metrics seam
A `metrics` module SHALL expose `markStartup`, `recordFrame`, `markInteractionsIdle`, and a read of
the current metrics, with an injectable clock for deterministic tests. The active meters SHALL be
no-ops unless `EXPO_PUBLIC_PERF_METRICS_ENABLED=true` (documented, default false), and SHALL never
perform network I/O. `markStartup()` SHALL be called at app root mount.

#### Scenario: Metrics stay inert by default
- **WHEN** the module is used without `EXPO_PUBLIC_PERF_METRICS_ENABLED=true`
- **THEN** no measurements are recorded and startup marking has no effect

#### Scenario: Metrics record when enabled
- **WHEN** the flag is true and measurements are marked
- **THEN** the sink exposes the recorded values under the injectable clock

### Requirement: Idle deferral
`deferUntilIdle(task, { timeoutMs })` SHALL run the task after interactions settle, falling back to a
timed callback at `timeoutMs` when idle does not arrive, with an injectable scheduler seam for tests.
It SHALL guarantee at most one pending task per module instance.

#### Scenario: Work runs after interactions
- **WHEN** a task is deferred and interactions subsequently settle
- **THEN** the task runs exactly once

#### Scenario: Fallback timeout fires
- **WHEN** interactions never settle before `timeoutMs`
- **THEN** the task still runs via the timeout fallback

### Requirement: Deterministic retry backoff
`backoffDelay(attempt, { baseMs, capMs })` SHALL grow exponentially (2^attempt) and cap at `capMs`;
it SHALL be deterministic (no jitter). The SyncCoordinator SHALL apply it when spacing retried
outbox operations, with injection points so existing coordinator behavior is unchanged by default.

#### Scenario: Backoff grows and caps
- **WHEN** attempts increase
- **THEN** the delay grows monotonically, never exceeds the cap, and is identical across runs

#### Scenario: Coordinator spaces retries by attempt
- **WHEN** an outbox operation fails mid-sync
- **THEN** its retry is tracked against the backoff schedule instead of retrying immediately

### Requirement: Automated security audit
`npm run security:check` SHALL scan the tracked working tree for committed secrets — private-key
blocks, keystore/key files, service-account JSON, EAS tokens, and populated environment placeholders
— and exit non-zero when any are found, deterministically and offline. `.env.example` and the
roadmap reference dirs SHALL be allowlisted.

#### Scenario: A clean tree passes
- **WHEN** no tracked file contains a secret pattern
- **THEN** the audit exits 0

#### Scenario: A sentinel secret is flagged
- **WHEN** a file contains a private key block or service-account shape
- **THEN** the audit exits non-zero and names the file

## MODIFIED Requirements

### Requirement: SyncCoordinator retry path (was) bounded attempts only
The coordinator SHALL continue to coalesce queued syncs, yield between drains, and honor
`MAX_OUTBOX_ATTEMPTS`, and SHALL additionally space retried drains per the deterministic backoff
schedule. Success-path behavior SHALL be unchanged.

#### Scenario: Existing failure handling still holds
- **WHEN** a gateway call fails during an outbox drain
- **THEN** the op still counts an attempt, conflicts are resolved per policy, and the run completes
  with the same `synced/retried/dropped` shape

## Design Constraints

- Zero new runtime or build dependencies; zero network; zero cost. Metrics/budgets/backoff/audit are
  pure or inert and fully unit-testable.
- Startup stays network-free; the only wiring is the env-guarded `markStartup` + first-idle defer.
- On-device FPS/memory/thermal profiling is a documented release-stage device activity; the budgets
  table is its acceptance contract.