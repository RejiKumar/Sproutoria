## Context

Stage 02 shipped a parent-owned, Firestore-backed child profile (nickname, avatar id, age band) and an
active-child selection; Stage 09 shipped a device-local progression store that is shared across every
child on the device. Stage 10 makes the child experience real: profile presentation, per-child
progression/session scoping, on-device child preferences, and a deterministic selected world — with
zero new dependencies, no Firestore writes, and no network during ordinary startup.

## Goals / Non-Goals

**Goals:**
- `src/child/` domain: curated avatar metadata (label + initial per `AvatarId`) and a minimal
  `ChildPreferences` model (`selectedWorldId`) with pure normalization and world resolution.
- Per-child progression: `progressByChild` in `useProgressionStore`, actions writing only under a
  given child id, selectors resolving a child's state, and non-attributable legacy payloads discarded.
- `usePreferencesStore` (AsyncStorage, per child) with `setSelectedWorld`.
- `ChildProfileCard` + Home rework (avatar/nickname/age band/world/start CTA), World/Progress/Play
  tabs and the play route reading/writing per active child.
- Deterministic world selection feeding the Stage 08 `buildWorldState` contract.
- Tests for all pure logic + stores + card + route updates; README/evidence/tasks.

**Non-Goals:**
- No parent dashboard aggregates (Stage 11), offline sync/queueing (12), character animation (13),
  content management (14), adaptive learning (15), monetization (16).
- No Firestore writes for preferences or progression, no new Firestore collections/fields, no auth
  changes, no new dependencies/assets/env.
- No in-app child account switching UI (active child stays parent-selected; switching stays in the
  gated parent area).

## Decisions

### 1. Per-child progression: `progressByChild`, keyed by child id
`useProgressionStore` changes from a single `progress` to `progressByChild: Record<childId,
ProgressionState>`. `recordOutcome(outcome, pack, childId)` and `recordResult(result, pack,
childId?, completedAt?)` write only under `childId`; a missing child id is a no-op. Selectors:
`selectChildProgress(state, childId)` (falls back to a stable `emptyProgression()` when absent or
`childId` is null, so tabs render safely) and `hasCollectedReward(state, childId, rewardId)`.
- Rationale: keeps the store a pure reducer over device-local maps; the active-child boundary stays in
  `@/parents`. The single shared storage key (`wondersprout/progression/v1`) is reused — the persisted
  shape becomes `{ progressByChild }`, so hydrating into a fresh empty map is natural.

### 2. Non-attributable legacy progression is discarded
The `merge` guard accepts only the `{ progressByChild }` shape; an old `{ progress }` payload from the
shared Stage 09 store cannot be attributed to any child, so it is dropped (device-local dev progress,
not product data) rather than assigned arbitrarily.
- Rationale: correctness of attribution beats preserving dev-only progress; the docs + evidence note
  the one-time migration.

### 3. Preferences: device-local, per child
`ChildPreferences = { selectedWorldId: string | null }`; `usePreferencesStore` persists
`preferencesByChild` under `wondersprout/preferences/v1` (AsyncStorage), with `setSelectedWorld(childId,
worldId | null)` and `selectPreferences(state, childId)` (defaults via `normalizePreferences`).
- Rationale: "selected world" is a child runtime preference, not parent-managed personal data; the
  architecture prefers device-local computation and strictly avoids new Firestore access.

### 4. Selected world resolves deterministically, default = first pack world
`selectedWorldFor(pack, preferences)` returns the pack world whose id equals `selectedWorldId`;
unknown or unset selections return the pack's first world; an empty pack returns null. The World tab
uses it instead of hardcoding `worlds[0]`.
- Rationale: preserves today's single-world experience unchanged while making multi-world selection
  data-driven and testable; later stages can seed more worlds without UI changes.

### 5. Avatar presentation is derived, asset-free
`src/child/avatars.ts` maps the curated `AvatarId` set to a label + initial (e.g., flower -> "Flower",
"F"); `avatarMeta(avatarId)` returns that metadata, falling back to a neutral `{ label: "Buddy",
initial: "B" }` for unknown ids. The card renders `AvatarBadge` seeded by the child id.
- Rationale: no emoji-no asset pipeline needed, deterministic colors already come from `accentColor`;
  matches the Stage 08 item-initial presentation decision.

### 6. Child-safe session flow wiring
Home gates the child experience on an active profile (unchanged empty/loading/error states) and
presents a start CTA to `/play`; the play route passes `activeChildId` into `recordResult`; without an
active child a session still plays but is not recorded. Parent controls stay behind `ParentGate`.
- Rationale: the child never sees auth/parent surfaces; recording strictly belongs to an identified
  child's session.

## Files

- New: `src/child/{avatars,preferences,index}.ts`, `src/child/__tests__/`, `src/state/preferencesStore.ts`,
  `src/state/__tests__/preferencesStore.test.ts`, `src/components/ChildProfileCard.tsx`,
  `src/components/__tests__/ChildProfileCard.test.tsx`, `openspec/changes/child-profile-v1/*`.
- Modified: `src/state/progressionStore.ts` + test, `app/(tabs)/index.tsx`, `app/(tabs)/world.tsx`,
  `app/(tabs)/progress.tsx`, `app/(tabs)/play.tsx`, `app/play/[gameId].tsx`, `app/parent.tsx`
  (avatar badge), `src/app-tests/__tests__/{home-tab,play-route}.test.*`, README, tasks, evidence.