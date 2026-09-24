## Context

Stages 09–11 persisted progression as a serialized AsyncStorage blob and treated Firestore as the only
parent-facing source: the old `FirestoreParentProvider` read/wrote children over the network and
reported offline state from failed reads. The child-facing game and the parent dashboard both need to
work with flaky connections, and profile writes must survive an offline moment without loss. Stage 12
moves the durable source of truth onto the device (SQLite), keeps Firestore as the cloud source of
truth, and layers a persisted outbox + background coordinator between the two.

## Goals / Non-Goals

**Goals:**
- Durable, migrated, parent-scoped local SQLite backing all parent/child domain data.
- Every local write is immediate; cloud writes are asynchronous, idempotent, and never block gameplay
  (no per-question/per-tap network calls).
- A coherent conflict/retry policy that keeps the outbox bounded and the cloud authoritative for
  child slots.
- Offline/retry states driven by real sync outcomes, not a live network probe.
- Full unit coverage of the data layer, sync layer, store, and hooks (256 tests, 44 suites).

**Non-Goals:**
- No native Firestore offline persistence (Firestore SDK offline cache is not enabled).
- No new backend / Cloud Functions / paid service (Spark tier stays).
- No later-stage scope: animation (13), content management (14), adaptive learning (15), monetization
  (16), notifications (17), analytics SDKs (18).
- No child login/account switching, no export tooling, no conflict-resolution UI (server wins silently).

## Decisions

### 1. SQLite is the app's durable database (`expo-sqlite` promise API)
`openDatabaseAsync`/`runAsync`/`getFirstAsync`/`getAllAsync`/`withTransactionAsync` back a `SqlDatabase`
seam (`src/db/types.ts`). One migration (`SCHEMA_VERSION = 1`, PRAGMA `user_version`) creates the
schema. AsyncStorage remains only for preferences/root-store convenience flags — never for domain data.
- Rationale: relational, queryable, transactional durability on-device with no new paid dependency;
  the seam keeps repositories testable without a native engine.

### 2. Repositories are the only data access (`src/db/repositories/`)
Children, progression (revisioned JSON blob), sessions (deterministic-id upsert), content meta, and
the outbox/`sync_meta` are all exposed through repository functions. UI and sync code never emit SQL.
- Rationale: one shape for reads and writes; a fake `SqlDatabase` (in-memory engine) lets tests run the
  exact statements the repositories emit.

### 3. Rows are parent-scoped
`children`, `progression`, and `sessions` are keyed by parent + child: PKs
`(parent_uid, child_id)` / `(parent_uid, child_id, session_id)`. Outbox rows carry `parent_uid`.
- Rationale: `CHILD_SLOT_IDS` are only unique per parent; global uniqueness would have let one parent's
  profile shadow another's (a real bug caught by the in-memory engine's conflict semantics).

### 4. Firestore is a cloud mirror with stable, idempotent doc ids
Write targets are `parents/{uid}/children/{childId}`, `parents/{uid}/children/{childId}/meta/progression`,
and `parents/{uid}/sessions/{sessionId}` (deterministic). Reads use `getDocs`/`getDoc`. No native
offline cache is used.
- Rationale: the same op retried converges instead of duplicating; progress @revision and a deterministic
  session id make `progression.sync` and `session.append` naturally idempotent.

### 5. Outbox with coalescing and an attempt ceiling
`enqueueOp` coalesces per `(kind, entity)` while pending. `MAX_OUTBOX_ATTEMPTS = 5`; a drained op past
the ceiling is dropped (drop is a no-op for idempotent ops, so it is always safe).
- Rationale: bounds storage growth and guarantees writes eventually converge or are intentionally
  abandoned with a recorded `lastConflict`.

### 6. Deterministic conflict resolution (`src/sync/conflicts.ts`)
`child.upsert` drops on a server-side refusal (`firestore/permission-denied`/`aborted`) because the
cloud is authoritative for slots — the local row is provisional and the next pull converges it.
`progression.sync`/`session.append`/`child.delete` always retry (idempotent; a delete of an absent doc
is a no-op success).
- Rationale: predictable, testable, server-wins — no UI escalation needed at this stage.

### 7. Single-flight coordinator with passive connectivity
`createSyncCoordinator` drains `listPending()` one op at a time (`pause()` between drains), re-queues a
second `requestSync` while running, bumps/drops/records conflicts, and sets `lastSyncedAt`/`lastError`/
`pendingCount` in a small zustand store. Connectivity (`reportConnectivitySuccess/Failure`) is derived
from sync and pull results only.
- Rationale: onboarding and gameplay are never blocked; the offline banner reflects what the sync layer
  actually knows.

### 8. Progression store is transient; persistence happens at the edge
`useProgressionStore` no longer uses `persist`/AsyncStorage. `hydrateProgressStore` seeds it from SQLite
at bootstrap; `recordOutcome`/`recordResult` compute the next state synchronously for the UI, then
fire-and-forget `persistProgressAfterOutcome` (progression + session upsert, outbox enqueue,
`requestAppSync`). A `.catch(() => undefined)` ensures the UI never sees a persistence failure.
- Rationale: gameplay always reads the live cache and never awaits I/O; durability still lands within
  microseconds locally and eventually in the cloud.

### 9. Hooks are local-first, keep their public contracts
`useChildProfiles` reads SQLite (and pulls on sign-in). `useCreateChild`/`useDeleteChild` validate,
mutate SQLite, enqueue `child.upsert`/`child.delete`, and `requestAppSync()`, returning the exact
`CreateChildResult`/`DeleteChildResult` shapes the route already consumes. `freeChildSlot` computes the
next unused slot from `CHILD_SLOT_IDS`. The old `FirestoreParentProvider` is deleted; its cloud duties
live in `src/sync/cloudGateway.ts`.
- Rationale: `parent.tsx` and tests keep working with zero API churn while reads/writes become instant.

### 10. Bootstrap is explicit and offline-safe
`useLocalFirstBootstrap` (mounted in `app/_layout.tsx`) opens + migrates SQLite, hydrates progression,
and, only when signed in, pulls children. Signed-out startup performs zero network work.
- Rationale: startup never touches the network (existing Stage 01 guarantee preserved) and data is
  already usable before any sync completes.

### 11. One cloud layer: RNFirebase
The non-native `firebase` JS SDK is removed (`src/config/@types/firebase-auth-rn.d.ts` deleted); all
auth/cloud access is `@react-native-firebase/*` configured via `google-services.json`. CI already
synces that file after prebuild.
- Rationale: consistent native initialization with the existing auth layer; one SDK surface to test.

## Files

- New: `src/db/` (`types.ts`, `database.ts`, `migrations.ts`, `index.ts`, `persistence.ts`,
  `bootstrap.ts`, `repositories/{children,progression,sessions,content,sync}Repository.ts`,
  `__tests__/inMemoryDb.ts` + migrations/repositories tests), `src/sync/` (`ops.ts`, `ids.ts`,
  `conflicts.ts`, `cloudGateway.ts`, `coordinator.ts`, `outboxWriters.ts`, `runtime.ts`,
  `__tests__/`), `src/parents/{connectivity,errors}.ts` (kept/shared by sync), `src/components/OfflineBanner.tsx`,
  `openspec/changes/offline-sync-v1/*`.
- Modified: `src/state/progressionStore.ts` (+ test), `src/parents/hooks.ts` (+ test), `src/parents/index.ts`,
  `app/_layout.tsx`, `app/parent.tsx`, `jest.setup.js`, `app.json`, `package.json`.
- Deleted: `src/parents/providers/FirestoreParentProvider.ts`, `src/parents/__tests__/provider.test.ts`,
  `src/config/@types/firebase-auth-rn.d.ts`, and the direct `firebase` dependency.