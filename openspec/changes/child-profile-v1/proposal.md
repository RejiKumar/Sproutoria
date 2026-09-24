# Proposal: child-profile-v1

## Why

Stages 02–09 gave WonderSprout a parent-owned child profile model and a device-local progression
store, but the child experience is still generic: progression is shared across every child on the
device, the Home tab greets a nickname with no avatar or age-band presentation, "selected world" does
not exist, and nothing ties a play session to the child who played it. Stage 10 owns the child-facing
experience — avatar, nickname, age band, preferences, selected world, profile presentation, and a
child-safe session flow where a completed session belongs to the active child only.

## What Changes

- **Child domain** `src/child/`: avatar metadata for the curated avatar set (label + initial per
  `AvatarId`, deterministic presentational fallback), and a minimal `ChildPreferences` model
  (currently `selectedWorldId`) with pure normalization and a pure selected-world resolver that falls
  back to the pack's default world.
- **Per-child session scoping**: `src/state/progressionStore.ts` becomes per-child — `progressByChild`
  keyed by the active child id, with `recordOutcome`/`recordResult` writing only to that child's
  progression and the play route passing the active child id; playing without an active child never
  writes progression. Legacy non-attributable single-shape progression is discarded on load so it can
  never leak into a child's records.
- **Preferences store** `src/state/preferencesStore.ts`: device-local (AsyncStorage) per-child
  preferences (`wondersprout/preferences/v1`) with a `setSelectedWorld` action — no Firestore writes.
- **World selection**: the World tab renders the active child's selected world via the Stage 08
  `buildWorldState` contract, defaulting deterministically to the pack's first world so the seeded
  content keeps working unchanged.
- **Profile presentation**: a `ChildProfileCard` component (avatar badge, nickname, age band, their
  world, start CTA) and a reworked Home tab that presents the active child distinctly from parent
  controls, keeping the existing loading/error/empty states and the parent-area link.
- **Polished consistency**: the parent area's child list badge uses the new avatar metadata so avatar
  presentation matches everywhere.

## Capabilities

### New Capabilities
- `child-experience` — per-child identity presentation (avatar/nickname/age band), device-local child
  preferences, selected-world resolution, and child-safe session scoping of progression.

### Modified Capabilities
- `progression-rewards` — the progression store is now keyed by child; session results are recorded
  under the active child only.
- `app-shell-navigation` / `world-building` — Home presents the child profile card; World renders the
  selected world and the active child's collected rewards.

## Impact

- **Code**: `src/child/` (+ tests), `src/state/progressionStore.ts` (per-child rework + tests),
  `src/state/preferencesStore.ts` (+ test), `src/components/ChildProfileCard.tsx` (+ test), rework
  `app/(tabs)/index.tsx`, `app/(tabs)/world.tsx`, `app/(tabs)/progress.tsx`, `app/(tabs)/play.tsx`,
  `app/play/[gameId].tsx` (+ app-route test updates), minor `app/parent.tsx` avatar-badge tweak.
- **APIs**: child entry points via `@/child`; stores via `@/state/{progressionStore,preferencesStore}`.
  No new dependencies, no Firestore writes, no network during ordinary startup, no AI, no assets/env.
- **Docs**: `README.md` Stage 10 section, `design.md`, `tasks.md`, `acceptance-evidence.md`;
  `openspec validate child-profile-v1` must pass.
- **Out of scope (later stages)**: parent dashboard analytics (11), offline sync/queueing (12),
  character animation (13), content management (14), adaptive learning (15), monetization (16).

## Dependencies

02-auth-parent-child-v1 (child profile model + active child), 03-app-shell-navigation-v1 (tabs,
Home empty state), 05-content-model-v1 (world model), 07-first-games-v1 (sessions/rewards),
08-world-building-v1 (`buildWorldState` contract), 09-progression-rewards-v1 (progression store they
extend with per-child scoping).