# Proposal: progression-rewards-v1

## Why

Stage 07 resolves session rewards and Stage 08 derives a world from them, but nothing persists: the
world store is only in memory and a restart wipes earned rewards. The roadmap's Stage 09 owns
progression — stars, XP, achievements, deterministic unlock conditions, skill practice tracking,
and non-competitive rewards — persisted on device so progress survives app restarts.

## What Changes

- **Progression domain** `src/progression/`: typed `ProgressionState` (per-game/level progress,
  XP, stars, collected reward ids, earned achievement keys, per-skill practice counts), pure
  deterministic rules (`starsForAccuracy`, `xpForOutcome`), a pure reducer
  (`applySessionOutcome`) that records a completed session, and deterministic unlock/achievement
  derivation (`levelIsUnlocked`, `achievementsEarned`).
- **Persisted store** `src/state/progressionStore.ts`: Zustand + `persist` over
  `@react-native-async-storage/async-storage` (already a dependency). Ordinary gameplay stays
  on-device — no Firestore writes for progression. Hydration is surfaced via an `isHydrated` flag so
  the UI can show loading until progress loads.
- **Completion wiring**: the play route records the session result into the persisted store
  (score/accuracy/correct/total/rewarded ids); the World tab now reads collected rewards from the
  persisted progression instead of the Stage 08 in-memory world store (which is removed — Stage 08
  explicitly deferred persistence to this stage).
- **Achievements content**: author the first four achievements in `content-pack.json` (Bright Start,
  Treasure Finder, Star Perfectionist, Explorer) and bump `meta.version` to `0.3.0` /
  `wondersprout-seed-v3` per the established pack-versioning rule.
- **Progress tab**: replaces its placeholder with XP, star totals, per-game best stars, earned vs
  locked achievements, and per-skill practice — as content-shell components over the persisted
  store; Play tab shows each game's unlocked levels count so unlock rules are observable.

## Capabilities

### New Capabilities
- `progression-rewards` — on-device persistence + deterministic rewards (stars/XP/achievements),
  unlock conditions, and skill practice tracking surfaced in the Progress tab.

### Modified Capabilities
- `world-building` (state source) — collected rewards now come from persisted progression; the
  in-memory world store is removed in favor of the persisted store.
- `first-games` / `content-model` (additive) — `achievements` seeded; validator stays as-is
  (collective id-uniqueness already applies).

## Impact

- **Code**: `src/progression/` (+ tests), `src/state/progressionStore.ts` (+ test), rewrite
  `app/(tabs)/progress.tsx`, adjust `app/(tabs)/world.tsx` + `app/play/[gameId].tsx` + their tests,
  delete `src/state/worldStore.ts` and its test, `content-pack.json` (achievements + version).
- **APIs**: progression entry via `@/progression`; UI reads/writes through
  `useProgressionStore`. No new dependencies, no Firestore, no network, no AI, no assets/env.
- **Docs**: `README.md` Stage 09 section, `design.md`, `tasks.md`, `acceptance-evidence.md`;
  `openspec validate progression-rewards-v1` must pass.
- **Out of scope (later stages)**: per-child-profile scoping (10), parent dashboard (11),
  offline sync (12), content management (14), adaptive learning (15).

## Dependencies

07-first-games-v1 (sessions/rewards), 08-world-building-v1 (world reads collected rewards).