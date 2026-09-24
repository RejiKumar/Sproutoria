# Proposal: parent-dashboard-v1

## Why

Stages 02–10 gave WonderSprout a parent-owned child profile model, a device-local per-child
progression store, and a child-facing Home/game experience — but the parent area still only manages
profiles and signs out. Parents have no way to see whether a child plays regularly, which skills are
being practiced, how games and the world are progressing, or what to try next. Stage 11 turns the
gated parent area into a read-only learning dashboard: activity, skills practiced, games completed,
seven-day trends, deterministic recommendations, and world progress per child — everything derived
on-device from the existing per-child progression store, child profiles, and the bundled content
pack, with zero new dependencies and no new Firebase access.

## What Changes

- **Bounded session log (on-device store)**: `ProgressionState` gains a `sessions` array (last 20,
  newest last) with minimal fields — `gameId`, `gameName`, `stars`, `xp`, `completedAt`. It is
  appended in the existing pure reducer and defaults to `[]` in `emptyProgression` and on hydration,
  so the persisted shape stays additive (key/version unchanged).
- **Dashboard domain** `src/dashboard/`: pure, read-only derivations — `childSummary` (totals,
  recent sessions), `skillsPracticed` (name, plays, accuracy from `correct/total`), `gamesCompleted`
  (per-game plays, best stars, completed levels), `weeklyActivity` (last-7-day session/XP buckets
  from the log), `recommendationsFor` (deterministic: first never-played game, least-practiced
  skill, next locked level per game), and `worldProgressFor` (placed vs total items via the Stage 08
  `buildWorldState` contract). No React, no persistence, no Firestore.
- **ParentDashboard component**: composes per-child summary sections (activity, skills, games,
  trends, recommendations, world progress) over the existing profile/active-child data and the
  progression store — pure-presentation and props-injected so component tests stay fast.
- **Route wiring**: `app/parent.tsx` renders the dashboard above child management, behind the
  existing `ParentGate`, keeping the profile CRUD and sign-out unchanged (account controls).

## Capabilities

### New Capabilities
- `parent-dashboard` — read-only, gated parent view of per-child learning: activity, skills
  practiced, games completed, seven-day trends, deterministic recommendations, and world progress,
  all derived on-device from the per-child progression store and bundled content.

## Impact

- **Code**: `src/dashboard/` (+ tests), `src/progression/types.ts` + `src/progression/rules.ts`
  (bounded `sessions`), `src/state/progressionStore.ts` hydration guard (`sessions` default),
  `src/components/ParentDashboard.tsx` (+ test), `app/parent.tsx` (dashboard section),
  `src/app-tests/__tests__/parent-route.test.tsx` (new route test), README Stage 11 section.
- **APIs**: store shape additive (`sessions`); selectors unchanged. No new dependencies, no
  Firestore reads/writes beyond the existing profile query, no network during ordinary startup, no
  AI, no assets/env.
- **Docs**: `README.md` Stage 11 section, `design.md`, `tasks.md`, `acceptance-evidence.md`;
  `openspec validate parent-dashboard-v1` must pass.
- **Out of scope (later stages)**: offline sync/queueing (12), character animation (13), content
  management (14), adaptive learning (15), monetization (16), notifications (17), analytics SDKs (18).

## Dependencies

02-auth-parent-child-v1 (profiles + active child + sign-out), 07-first-games-v1 (sessions/games),
08-world-building-v1 (`buildWorldState` and pack world items), 09-progression-rewards-v1 (per-game/
skill aggregates), 10-child-profile-v1 (per-child `progressByChild`).