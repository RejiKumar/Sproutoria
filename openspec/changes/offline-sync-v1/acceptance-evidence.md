# Acceptance Evidence — offline-sync-v1

## Spec cross-check

| Requirement | Evidence |
| --- | --- |
| Durable local DB + migration | `src/db/migrations.ts` (SCHEMA_VERSION=1, PRAGMA user_version), `src/db/database.ts`; `src/db/__tests__/migrations.test.ts` (runs once, tables created) |
| Reads/writes never network | `src/db/repositories/*` operate only on the `SqlDatabase` seam; `src/db/__tests__/repositories.test.ts` drives them with the in-memory engine; startup (`useLocalFirstBootstrap`) does zero network when signed out |
| Parent-scoped rows | PKs `(parent_uid, child_id)` / `(parent_uid, child_id, session_id)` in `migrations.ts`; multi-parent collision coverage in `repositories.test.ts` |
| Repository facade | All app SQL lives in `src/db/repositories/`; UI/sync call repositories only (`src/parents/hooks.ts`, `src/sync/coordinator.ts`, `src/state/progressionStore.ts`) |
| Transient store + edge persistence | `src/state/progressionStore.ts` (no `persist`), `hydrateProgressStore`, `persistProgressAfterOutcome`; `progressionStore.test.ts` (signed-out local-only, signed-in persists) |
| Outbox persistence + coalescing | `src/db/repositories/syncRepository.ts` (`enqueueOp` coalesce per kind+entity, pending/done/attempts); `coordinator.test.ts` + `progressionStore.test.ts` assert coalesced ops |
| Idempotent cloud writes | Stable doc ids in `src/sync/cloudGateway.ts`; deterministic `sessionIdFromOutcome` + revision; `coordinator.test.ts` "retried ops do not duplicate" via revision pass-through |
| Single-flight coordinator + queued rerun | `src/sync/coordinator.ts` (`running`/`queued`, `pause()` between drains); `coordinator.test.ts` drain/ack/racing-passes |
| Conflict + ceiling policy | `src/sync/conflicts.ts` + `conflicts.test.ts`; drop before final attempt in `coordinator.ts` (offline-retry test verifies 5 attempts then drop); `lastConflict` recorded + asserted |
| Offline status from sync | `src/parents/connectivity.ts` driven only by `reportConnectivitySuccess/Failure`; covered in `coordinator.test.ts` alongside drain outcomes |
| Retry re-syncs | `app/parent.tsx` Retry → `invalidateQueries` + `requestAppSync()`; `parent-route.test.tsx` renders banner surface with query provider |
| Local-first hooks | `src/parents/hooks.ts` + `hooks.test.tsx` (SQLite reads, create/delete enqueue, limit-reached, not-found, contracts preserved) |

## Gate table

| Gate | Result |
| --- | --- |
| `npm run typecheck` | pass |
| `npm run lint` | pass (0 errors / 0 warnings) |
| `npm run format:check` | pass |
| `npm test` | 256 passed / 44 suites |
| `npx expo-doctor` | 21/21 checks passed |
| `npm run validate:env -- qa` | OK (qa / wondersprout-759a5) |
| `openspec validate offline-sync-v1 --type change` | pass |

## Known limitations (device/config, deferred)

- No physical device/emulator available in this environment; native prebuild/`expo run:android` not
  exercised here. Native Firebase config relies on `google-services.json` synced by CI after prebuild
  (`release-qa-apk.yml`, `scripts/sync-google-services.mjs`); onboarding the app onto a personal
  device is a documented manual step for QA/promotion.
- Recency/conflict UX is intentionally server-wins (drop + next-pull convergence); no UI escalation.
- The `firebase` JS SDK was removed; only `@react-native-firebase/*` remains.

## Stage hygiene

- Changes staged on `qa` only. `prod` untouched (still at `cbda80f`). No push performed.
- Out-of-scope roadmap restructure files (`WonderSprout-OpenSpec-Roadmap-v{1,2}`) excluded from the
  commit.