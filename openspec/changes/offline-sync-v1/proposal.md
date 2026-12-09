# Proposal: offline-sync-v1

## Why

Stages 09–11 made WonderSprout fully device-first: progression, world building, and the parent
dashboard all read from an on-device per-child store, and profile CRUD hit Firestore through a single
facade. But "on-device" meant a serialized blob in AsyncStorage and profile reads that needed the
network to be useful — so a child playing on the sofa, or a parent managing profiles with a dead
signal, either lost data or hit an error. Stage 12 makes the device truly local-first: a durable
SQLite database is the app's data layer, every write lands there immediately, cloud writes go through
a persisted outbox drained by a background sync coordinator, and the UI only reports status (syncing,
offline, retrying) instead of waiting on the network. No native Firestore offline mode, no per-question
cloud calls, no new backend.

## What Changes

- **SQLite is the durable local database** (`src/db/`). `expo-sqlite` (promise API) is wrapped in a
  small `SqlDatabase` seam; one `SCHEMA_VERSION` + PRAGMA `user_version` migration bootstraps tables for
  children, per-child progression blobs, completed sessions, content metadata, sync metadata, and the
  outbox. Rows are **parent-scoped** — slot ids are unique per parent, not globally — so one device can
  hold several parents' data without collisions.
- **Repository layer** (`src/db/repositories/`): children (read/create/delete), progression
  (revisioned JSON blob upsert), sessions (deterministic-id upsert + recent list), content (meta blob),
  sync (outbox enqueue with per-kind/entity coalescing, pending list, attempts, drop, `sync_meta`).
  Repositories depend only on the `SqlDatabase` seam; tests drive them through an in-memory SQL engine
  (`src/db/__tests__/inMemoryDb.ts`).
- **Cloud gateway + coordinator** (`src/sync/`): `CloudWriteGateway` implemented with RNFirebase
  (upsert child, delete child, sync progression, append session, pull children) using stable doc ids so
  retries are idempotent. `SyncCoordinator` drains the outbox single-flight, yields between drains,
  bumps attempts, drops ceiling-exhausted ops, records the last conflict, and reports connectivity.
- **Progression store goes transient** (`src/state/progressionStore.ts`): zustand no longer persists
  to AsyncStorage. Startup hydrates it from SQLite; `recordOutcome`/`recordResult` write to SQLite,
  enqueue progression + session outbox ops, and trigger a non-blocking sync — gameplay never awaits the
  network.
- **Parent hooks become local-first** (`src/parents/hooks.ts`): reads come from SQLite (with a
  background pull on sign-in), creates/deletes mutate SQLite then enqueue `child.upsert`/`child.delete`
  and request sync. The old `FirestoreParentProvider` is deleted; `CreateChildResult`/`DeleteChildResult`
  contracts are unchanged.
- **Bootstrap + indicator**: `useLocalFirstBootstrap` (root layout) opens/migrates SQLite, hydrates
  progression, and pulls children on sign-in. The existing offline banner is now driven by sync
  outcomes; its Retry button invalidates the list query and requests a sync.
- **Native config**: the `firebase` JS SDK is removed (RNFirebase only); `expo-sqlite` config plugin
  added to `app.json`.

## Capabilities

### New Capabilities
- `offline-local-db` — durable, migrated, parent-scoped local SQLite storage behind a repository
  facade used by UI and sync alike.
- `offline-sync` — persisted outbox drained by a single-flight coordinator with idempotent cloud
  writes, conflict/drop policy, pull reconciliation, and retry behavior.
- `offline-indicator` — offline/syncing state derived from sync outcomes plus a retry that triggers a
  new sync pass.

## Impact

- **Code**: `src/db/` (types, database, migrations, repositories, persistence, bootstrap + tests),
  `src/sync/` (ops, ids, conflicts, cloudGateway, coordinator, outboxWriters, runtime + tests),
  `src/state/progressionStore.ts`, `src/parents/hooks.ts` + `index.ts`, deleted
  `src/parents/providers/FirestoreParentProvider.ts` (+ provider test), `app/_layout.tsx`,
  `app/parent.tsx`, `jest.setup.js`, `app.json`, `package.json` (JS SDK removed, RNFirebase kept).
- **APIs**: hooks keep `CreateChildResult`/`DeleteChildResult`; `useProgressionStore` public surface
  unchanged (hydration now explicit). Progression blob persisted in SQLite, not AsyncStorage.
- **Docs**: `README.md` Stage 12 section, `design.md`, `tasks.md`, `acceptance-evidence.md`;
  `openspec validate offline-sync-v1` must pass.
- **Out of scope (later stages)**: character animation (13), content management (14), adaptive learning
  (15), monetization (16), notifications (17), analytics SDKs (18).

## Dependencies

02-auth-parent-child-v1 (parent UID + gate), 07-first-games-v1 (session results), 09-progression-rewards-v1
(`ProgressionState`), 10-child-profile-v1 (per-child progression + `CHILD_SLOT_IDS`),
11-parent-dashboard-v1 (ParentDashboard reads) — plus RNFirebase (already the auth layer).