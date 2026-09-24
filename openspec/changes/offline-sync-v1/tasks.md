## Stage 12: offline-sync-v1

## 1. Local SQLite data layer (`src/db/`)

- [x] 1.1 `SqlDatabase` seam (`types.ts`: `execAsync`, `runAsync`, `getFirstAsync`, `getAllAsync`,
  `withTransactionAsync`, `SqlRunResult`) + prod adapter (`database.ts`: lazy `getSqlDatabase`,
  `resetSqlDatabaseForTests`)
- [x] 1.2 One migration (`SCHEMA_VERSION = 1`, PRAGMA `user_version`) creating parent-scoped
  `children`/`progression`/`sessions` + `content_meta`/`sync_meta`/`outbox` (`migrations.ts`)
- [x] 1.3 Repositories: children (parent-scoped get/upsert/remove/list), progression (revisioned blob
  get/upsert/getAll/remove), sessions (idempotent upsert, recent list, count, remove-by-child), content
  meta, sync outbox (coalescing enqueue, pending, done, attempts, drop, `sync_meta`) — `index.ts` barrel
- [x] 1.4 In-memory SQL engine `src/db/__tests__/inMemoryDb.ts` executing the repo statement subset;
  `migrations.test.ts` + `repositories.test.ts` green
- [x] 1.5 `persistence.ts`: `sessionIdFromOutcome`, `persistProgressAfterOutcome` (progression upsert +
  session upsert + outbox enqueue + `requestAppSync`), `loadProgressionForParent`
- [x] 1.6 `bootstrap.ts`: `useLocalFirstBootstrap` — open+migrate, hydrate store, pull children on sign-in;
  wired into `app/_layout.tsx`

## 2. Sync layer (`src/sync/`)

- [x] 2.1 `ops.ts`: op kinds, typed payloads (`SessionSyncRecord` incl. sessionId, `ProgressionSyncPayload`),
  `MAX_OUTBOX_ATTEMPTS = 5`, `SyncRunResult`; `ids.ts`: `newOperationId`
- [x] 2.2 `conflicts.ts`: deterministic retry/drop rules (cloud-authoritative `child.upsert` drop,
  idempotent retries, ceiling drop) + tests
- [x] 2.3 `cloudGateway.ts`: `CloudWriteGateway` + RNFirebase `createFirestoreCloudGateway` with stable
  doc ids (`parents/{uid}/children/{childId}`, `.../meta/progression`, `parents/{uid}/sessions/{sessionId}`)
- [x] 2.4 `coordinator.ts`: single-flight `SyncCoordinator` (drain with yield, queued re-run, attempts,
  conflict drop + `lastConflict`, connectivity reporting, `useSyncStatus`); pre-ceiling drop before the
  final network attempt; `outboxWriters.ts` enqueue helpers; `runtime.ts` singletons (`getRepositories`
  opens+migrates), `requestAppSync`, `pullAppChildren`
- [x] 2.5 Sync tests: `conflicts.test.ts` + `coordinator.test.ts` (drain, coalescing, offline retry +
  ceiling, pull reconcile)

## 3. Store + hooks rework

- [x] 3.1 `progressionStore.ts`: transient (no persist middleware); `hydrate(entries)`/`setHydrated`/
  `hydrateProgressStore`; `recordOutcome`/`recordResult` persist via persistence service with
  `currentParentUid()` (auth store) and sync request; tests rewritten (signed-out local-only,
  signed-in persists + outbox ops) and green
- [x] 3.2 `parents/hooks.ts`: `useChildProfiles` reads SQLite + sign-in pull; `useCreateChild`/
  `useDeleteChild` validate → SQLite → outbox → `requestAppSync`, preserving `CreateChildResult`/
  `DeleteChildResult` and `childCapReached`; `useActiveChild` uses the same list query; tests rewritten
  with in-memory repos (local reads, upsert/delete enqueued, limit-reached, not-found)
- [x] 3.3 `parents/index.ts` drops `firestoreParentProvider`; `FirestoreParentProvider.ts` +
  `provider.test.ts` deleted (cloud duties moved to `cloudGateway.ts`)
- [x] 3.4 `app/parent.tsx`: OfflineBanner Retry invalidates profiles and calls `requestAppSync()`;
  `parent-route.test.tsx` updated (QueryClientProvider + new `@/parents` mock surface)

## 4. Native/config + SDK cleanup

- [x] 4.1 `jest.setup.js`: `expo-sqlite` mock (throws on `openDatabaseAsync`), RNFirebase app/auth/
  firestore mocks; `expo-sqlite` plugin added to `app.json`
- [x] 4.2 `npm uninstall firebase`; deleted `src/config/@types/firebase-auth-rn.d.ts`; typecheck green

## 5. Gates + Evidence

- [x] 5.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`
  (256 passing / 44 suites), `npx expo-doctor` (21/21), `npm run validate:env -- qa` — all green
- [x] 5.2 `openspec validate offline-sync-v1 --type change` passes; README Stage 12 section +
  `acceptance-evidence.md` written
- [x] 5.3 No later-stage scope (no animation/content-management/adaptive/monetization/notifications/
  analytics); Firestore Spark only

## 6. Acceptance

- [x] 6.1 Confirm by test: local durability + parent scoping; outbox coalescing + ceiling drop;
  idempotent retries; conflicts recorded; transient store persists at the edge; hooks keep contracts
  and never await network; signed-out startup does zero network work
- [x] 6.2 Confirm git status contains only Stage 12 changes on `qa`; `prod` untouched