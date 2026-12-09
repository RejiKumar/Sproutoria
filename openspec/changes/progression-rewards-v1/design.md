## Context

Stages 07–08 deliver sessions, reward resolution, and a data-driven world, but all progress is
ephemeral (in-memory). This stage makes progress real and durable on-device: stars, XP,
achievements, unlock conditions, and skill practice, persisted via AsyncStorage with deterministic,
pure rules so behavior is testable and stable across restarts. Firebase stays out of gameplay
(matches "ordinary gameplay primarily on-device" and the Spark-tier guardrail).

## Goals / Non-Goals

**Goals:**
- Persist completed-session progress (game/level bests, XP, stars, collected rewards, achievement
  keys, per-skill practice) on-device and reload it across restarts.
- Deterministic, pure reward rules (stars/XP) and deterministic unlock + achievement derivation.
- Replace the Stage 08 in-memory world store with the persisted progression store as the single
  source of truth for collected rewards.
- Surface progress in the Progress tab (XP, stars, per-game stars, achievements, skills) with
  loading/empty states; Play tab shows unlocked-levels counts.
- Zero new dependencies (AsyncStorage already present), no Firestore/network/AI, no assets/env.

**Non-Goals:**
- No per-child-profile scoping yet (State 10) — one device progression table, structured so a
  child-slot key can be added later.
- No parent dashboard (11), offline sync (12), adaptive learning (15).
- No level-picker UI or per-game-style screens; unlock rules are derived, tested, and shown as
  counts — the play route still starts the game's first level.

## Decisions

### 1. Device-local persistence via AsyncStorage (Zustand `persist`)
`src/state/progressionStore.ts` uses Zustand's `persist` middleware with
`createJSONStorage(() => AsyncStorage)` under key `wondersprout/progression/v1`. Only the
`ProgressionState` slice is persisted (`partialize`); hydration state is exposed as
`isHydrated` via `onRehydrateStorage` so the Progress tab renders a loading state until progress
loads. Rationale: on-device by default, cost-free, and no Firestore writes in ordinary gameplay —
matching the roadmap requirement "Keep ordinary gameplay primarily on-device."

### 2. Progression data model (`src/progression/types.ts`)
- `PrLevelProgress { plays; bestScore; bestAccuracy; bestStars; lastCompletedAt }`
- `PrGameProgress { plays; xpEarned; starsEarned; levels: Record<levelId, PrLevelProgress>; lastPlayedAt }`
- `PrSkillPractice { plays; correct; total }`
- `ProgressionState { version: 1; totalXp; totalStars; games: Record<gameId, PrGameProgress>;
  collectedRewardIds: string[]; achievedKeys: string[]; skills: Record<skillId, PrSkillPractice>;
  updatedAt: number | null }`
Achievements are referenced by their stable content `key` (not id) so earned-keys survive pack
edits. Rationale: minimal child data (the roadmap says "Keep child data minimal"), no PII, only
counters/aggregates.

### 3. Deterministic pure rules (`src/progression/rules.ts`)
- `starsForAccuracy(accuracy)`: `>= 0.9` → 3, `>= 0.5` → 2, else 1 (every completed session earns
  at least one star).
- `xpForOutcome(outcome)`: `score + correct * 5 + rewardedIds.length * 15`.
- `applySessionOutcome(state, outcome, pack)`: pure reducer returning a new state —
  updates game/level bests (best stars/score/accuracy, plays), runs `xpForOutcome` +
  `starsForAccuracy`, merges `rewardedIds` into `collectedRewardIds`, increments per-skill practice
  from `game.skillIds` (play +1, correct/total added), then recomputes `achievedKeys` via the
  satisfaction table.
- Tests cover the reducer, best-keeping, idempotent merge, skill accounting, and XP/star arithmetic.

### 4. Deterministic unlocks + achievements (`src/progression/unlocks.ts`)
- `levelIsUnlocked(pack, state, level)`: `level.order === 1` or the previous level (same game,
  `order - 1`) has a completed play.
- `unlockedLevelCount(pack, state, gameId)` drives the Play-card caption "Levels 1–k of n".
- `achievementsEarned(pack, state)`: satisfaction table keyed by achievement `key` —
  `first-play` (total plays ≥ 1), `first-reward` (collected ≥ 1), `star-perfect` (any
  `bestStars === 3`), `explorer` (all pack games played). Unknown keys never satisfy.
- Rationale: deterministic by construction (pure functions of (pack, state)); fully unit-tested.

### 5. Achievements content + pack version bump
`content-pack.json` `achievements` gains four entries with keys just above; `meta.version` →
`0.3.0`, `packName` → `wondersprout-seed-v3`, per the Stage 07 rule that every pack-edit stage
bumps an additive-compatible version. `bundled.test.ts` + `hooks.test.tsx` update.

### 6. Store + UI wiring
- Play route: on completion, build an `outcome` from `SessionResult` (`correct` = correct attempts,
  `total` = attempts length) and call `recordOutcome(outcome, pack)` (which also collects rewards).
- World tab: reads `progress.collectedRewardIds` from `useProgressionStore`; the Stage 08
  `worldStore` (`collectRewards`/`hasReward`/`collectedRewardIds`) and its helper are removed —
  Stage 08 explicitly deferred persistence here. `collectResultRewards` behavior is folded into
  `recordOutcome`.
- Progress tab: while `!isHydrated` → `LoadingState`; else heading + "XP · stars" caption, per-game
  cards (best stars as ★ glyphs, plays), achievements section (earned highlighted, locked muted),
  per-skill practice (plays + accuracy). No plays yet → a small empty message still showing the
  structure. Play tab adds the unlocked-levels caption under each game card.
- All UI reads go through the pressable `Card`/`Text` design system; no new components required
  beyond a small `StarRow` presentational helper in `progress.tsx`.

## Risks / Trade-offs

- **One device-wide progression table** (not per child) → deliberate; Stage 10 scopes by child slot
  and can partition this same shape (or migrate it) without rework of the rules.
- **Achievements keyed by content `key`** → a content author could rename a key and orph a
  definition; acceptable here (bundled pack is versioned) and keeps earned state independent of ids.
- **AsyncStorage hydration latency** → surface `isHydrated`; ordinary startup stays offline and
  fast (single local JSON read).
- **Deliberate, small persistence footprint** → counters/aggregates only; no PII, well under the
  "child data minimal" constraint.

## Migration Plan

Additive stage on `qa`: new `src/progression/` + `progressionStore`, author achievements (version
bump), rewire world/play/progress tabs, remove `worldStore`. Rollback = revert commit; world tab
falls back to its Stage 08 shape and progress returns to the placeholder. Persisted key is new and
empty on first install; no prior data to migrate.

## Open Questions

- None.