## Context

Stage 09 shipped device-local progression aggregates; Stage 10 scoped that store per child
(`progressByChild`) with per-child preferences and a child-facing Home. The parent area (`app/parent.tsx`)
still only lists/creates/deletes child profiles and signs out. Stage 11 adds a read-only parent
dashboard that surfaces what the child is doing — activity, skills, games, trends, recommendations,
world progress — derived entirely on-device from the already-persisted per-child store, the child
profiles, and the bundled content pack. No new services, no Firestore writes, no analytics SDKs.

## Goals / Non-Goals

**Goals:**
- Bounded, on-device session log (`sessions`, last 20) appended by the existing reducer so activity
  and seven-day trends are data-driven rather than invented from aggregates.
- `src/dashboard/` pure derivations: per-child summary, skills practiced (with accuracy), games
  completed, weekly activity, deterministic recommendations, world progress.
- `ParentDashboard` component (props-injected, pure presentation) wired into `app/parent.tsx` behind
  the existing `ParentGate`, preserving profile CRUD and sign-out (account controls).
- Tests: dashboard domain unit tests, reducer/session-log tests, component test, updated route test;
  README/evidence/tasks.

**Non-Goals:**
- No offline sync/queueing (12), character animation (13), content management (14), adaptive learning
  (15), monetization (16), notifications (17), analytics SDKs (18).
- No new dependencies (no chart/date libraries), no Firestore reads/writes beyond the existing profile
  query, no network during ordinary startup, no AI/ML recommendations (deterministic only), no new
  assets/env.
- No child login/account switching, no exports/reports, no messaging, no per-session breakdown beyond
  the bounded 20-session log, no changing of progression from the dashboard (read-only).

## Decisions

### 1. Bounded session log lives in `ProgressionState`
`ProgressionState` gains `sessions: PrSession[]` with `{ gameId, gameName, stars, xp, completedAt }`.
`applySessionOutcome` appends one entry and keeps the last 20 (`MAX_SESSION_LOG`). `emptyProgression`
defaults to `[]`; the store hydration guard keeps only a well-formed array (bounded). Shape stays
additive; key `wondersprout/progression/v1` and `version: 1` are unchanged.
- Rationale: "activity" and "trends" need time-series data the aggregates do not carry; a bounded,
  child-safe, on-device log deliberately avoids growing unboundedly and avoids any PII (no free-form
  text, no timestamps beyond completion time for trends).

### 2. Dashboard is a pure, read-only domain (`src/dashboard/`)
Pure functions take `(pack, profile, progress, now)` and return plain data — `childSummary`,
`skillsPracticed`, `gamesCompleted`, `weeklyActivity`, `recommendationsFor`, `worldProgressFor`.
None of them read stores, hooks, or Firestore.
- Rationale: matches the existing pure-domain pattern (`src/progression`, `src/world`); keeps business
  logic unit-testable and the component a thin renderer.

### 3. Recommendations are deterministic and capped
`recommendationsFor(pack, progress)` returns up to three, in stable order, deduped by key: the first
never-played game ("Try {game}"), the least-practiced skill (ties resolved by pack order, only when it
has been practiced at least once, otherwise the first skill), and the next locked/uncompleted level per
game (from `unlockedLevelCount`/`totalLevelCount`). No heuristics beyond these, no AI.
- Rationale: honest, testable, "recommend what to try next" without predicting the child or spending
  quota; the roadmap's cost guardrails exclude any paid/ML path here.

### 4. Trends are last-7-day buckets from the session log
`weeklyActivity(progress, now)` buckets the log's `completedAt` timestamps into the trailing 7 days
(latest-first), returning `{ dayLabel, sessions, xp }` per bucket plus the peak for bar scaling; days
are labeled with a fixed-letter array derived from `getDay()` (locale-free). Sessions older than the
window are ignored (the log is bounded anyway).
- Rationale: no date library, deterministic in tests by injecting `now`.

### 5. ParentDashboard is props-injected and composable
`<ParentDashboard children={profiles} progressByChild={...} pack={pack} />` renders one summary
section per child using `Card`/`Text`/`AvatarBadge` primitives; `app/parent.tsx` supplies data from
`useChildProfiles`, `useProgressionStore`, and `useContentPack`. Load/error states for profiles stay
in the route (existing `ChildList` behavior); the dashboard adds its own "no children yet" and "no
activity yet" empty sections.
- Rationale: keeps the component trivially testable without mocking hooks, and reuses the existing
  profile loading surface instead of duplicating it.

### 6. "Games completed" and "skills practiced" reuse existing aggregates
`gamesCompleted` derives per-game `plays`, best stars (`Math.max` over level bests), completed level
count (levels with ≥ 1 play), and XP earned from `progress.games` + pack game metadata. `skillsPracticed`
joins `progress.skills` with pack skill names and computes accuracy = `correct/total` (0 when `total` is 0),
ordered by plays descending.
- Rationale: no new state, truthful values, deterministic.

### 7. World progress reuses the Stage 08 contract
`worldProgressFor(pack, progress)` maps each pack world through `buildWorldState(pack, world.id,
progress.collectedRewardIds)` → `{ placedCount, totalCount }`, plus the pack-wide collected vs total
reward count. Renders as "N of M placed" and "collected X of Y rewards".
- Rationale: one source of truth for what a child's world looks like; the child World tab and the
  parent dashboard can never disagree.

### 8. Account controls stay as Stage 02
Sign-out remains the account control (already present). Password reset, email verification, and
per-parent dashboard settings are out of scope.
- Rationale: auth surface is locked by Stage 02; the dependency list for this stage is 09/10 only.

## Files

- New: `src/dashboard/{index,summary,trends,recommendations,world}.ts` + `src/dashboard/__tests__/`,
  `src/components/ParentDashboard.tsx` + `src/components/__tests__/ParentDashboard.test.tsx`,
  `src/app-tests/__tests__/parent-route.test.tsx`, `openspec/changes/parent-dashboard-v1/*`.
- Modified: `src/progression/types.ts` (`PrSession` + `sessions`), `src/progression/rules.ts`
  (append + cap), `src/progression/index.ts` (exports), `src/state/progressionStore.ts` hydration
  guard, `app/parent.tsx` (dashboard section), `src/state/__tests__/progressionStore.test.ts`,
  `src/progression/__tests__/rules.test.ts`, `src/app-tests/__tests__/home-tab.test.tsx` (if needed),
  README.