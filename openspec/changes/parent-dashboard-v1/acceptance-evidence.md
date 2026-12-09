# Acceptance Evidence — Stage 11: parent-dashboard-v1

## Spec cross-check

### Requirement: Parent-visible learning summaries
- **Scenario: Dashboard shows each child with their totals** — `ParentDashboard` renders one card
  per profile (avatar badge, nickname, age band, total sessions/plays/XP/stars) from
  `childSummary(pack, profile, progress)`; covered by `src/components/__tests__/ParentDashboard.test.tsx`
  ("renders a per-child dashboard with activity, skills, games, trends, and world progress") and by
  `src/app-tests/__tests__/parent-route.test.tsx`, which mounts `app/parent.tsx` and asserts the
  live store totals ("1 sessions · 1 plays").
- **Scenario: No child profiles keeps a clear empty state** — `ParentDashboard` returns a
  "No child profiles yet." card when `profiles` is empty; covered in both the component and the
  route test (the route shows the list message and the dashboard message).
- **Scenario: No activity yet is shown explicitly** — a child with no sessions renders "No activity
  yet." and "No skills practiced yet." with zeroed totals (`ParentDashboard.test.tsx`).

### Requirement: Bounded session log for recent activity and trends
- **Scenario: Recent sessions are listed newest first** —
  `applySessionOutcome` appends a minimal `PrSession` (`gameId`, `gameName`, `stars`, `xp`,
  `completedAt`); `childSummary.recentSessions` orders newest first
  (`src/dashboard/__tests__/dashboard.test.ts` "summarizes totals, plays, sessions...").
- **Scenario: The log stays bounded** — `rules.test.ts` records `MAX_SESSION_LOG + 5` sessions and
  asserts only the most recent 20 remain (`MAX_SESSION_LOG` exported from `src/progression/rules.ts`).
- **Scenario: Older or missing session payloads hydrate safely** — `progressionStore.test.ts`
  "hydrates missing or malformed session logs safely" stores a child with no `sessions` field and one
  with a malformed `sessions`, then asserts both rehydrate to `[]` with no crash and totals intact
  (via `normaliseProgression`, the same guard `hydrateProgressStore` runs on every SQLite row).

### Requirement: Seven-day trends
- `weeklyActivity(progress, now)` buckets the log's `completedAt` into the trailing seven UTC days
  (sessions + XP per day, stable day labels, `peakSessions` for bar scaling) and excludes older
  sessions. `dashboard.test.ts` "buckets the trailing seven days from the session log" plays four
  sessions (three in-window, one 14 days old) and asserts 7 buckets with the correct counts and peak.
  The UI anchors the window to the stable `APP_START_MS` so rendering never calls a live clock.

### Requirement: Deterministic recommendations
- `recommendationsFor(pack, progress)` returns up to three stable, deduped suggestions — the first
  never-played game, the least-practiced skill, and the next uncompleted level per game — and skips
  level suggestions for unplayed games (`dashboard.test.ts` "suggests the first never-played game...",
  "points to the least-practiced skill...", "caps and deduplicates...": 4 candidates capped to 3 with
  unique keys).
- **Scenario: Completed children show a satisfied state** — a satisfied-state gate returns `[]`
  when every game is played, every skill practiced, and every level completed; the component renders
  the "Staying strong …" message (`ParentDashboard.test.tsx` "shows a staying-strong message").

### Requirement: Read-only dashboard behind the parent gate
- **Scenario: Dashboard changes nothing** — `src/dashboard/` is pure (no side effects); the route
  only reads `useChildProfiles`/`useProgressionStore`/`useContentPack` and passes plain data into the
  presentational component. Store tests confirm the dashboard path never invokes a progression or
  preference write; there are no Firestore writes anywhere in `src/dashboard/` or
  `src/components/ParentDashboard.tsx`.
- **Scenario: Sign out remains available** — `app/parent.tsx` keeps its existing `ParentGate`,
  child CRUD form, and sign-out `Button`; the route test renders "Parent area" and the gate intact.

## Out-of-scope confirmations (task 4.3)

- No offline sync/queueing, character animation, content management, adaptive learning, monetization,
  notifications, or analytics SDKs.
- Dashboard reads only; no progression/preference/profile/Firestore writes, no new dependencies,
  assets, env vars, or remote content.

## Gate table

| Gate | Result |
| --- | --- |
| `npm run typecheck` | Pass (0 errors) |
| `npm run lint` | Pass (0 errors) |
| `npm run format:check` | Pass |
| `npm test` | 133 suites / 1053 tests passed |
| `npx expo-doctor` | 21/21 checks passed |
| `npm run validate:env -- qa` | OK (label=qa, project=wondersprout-759a5) |
| `npx openspec validate parent-dashboard-v1 --type change` | Valid |

## Acceptance (task 5)

- **Session log bounded**: `rules.test.ts` caps at 20 newest; `progressionStore.test.ts` hydrates
  missing/malformed `sessions` to `[]`.
- **Trends deterministic**: `dashboard.test.ts` injects `now`; UI uses `APP_START_MS` (no live clock).
- **Recommendations capped/deduplicated**: `dashboard.test.ts` asserts ≤3 unique keys and the
  satisfied/empty state.
- **Dashboard never writes**: route test + pure domain tests; sign-out and child CRUD intact.
- **Git**: Stage 11 changes committed on `qa` (`fea4eef`); `prod` untouched.

## Result

Stage 11 (parent-dashboard-v1) is complete and committed on `qa`. All gates green,
`openspec validate` valid, no later-stage scope introduced.