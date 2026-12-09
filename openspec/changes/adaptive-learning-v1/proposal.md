# Proposal: adaptive-learning-v1

## Why

WonderSprout always opens a game at its first level (`firstLevel` in `app/play/[gameId]`), so every
session is identical for every child regardless of how they performed. The roadmap calls for
deterministic difficulty adaptation from performance history — a child who clears a level gets to the
next one sooner, a child who is struggling is kept on the same level for gentle review, and no child
is ever pushed past the levels they have unlocked. This stage builds a pure, testable decision engine
that picks the session level and explains why in neutral, child-safe copy.

## What Changes

- **Deterministic adaptation engine** in `src/adaptive/`: `recommendLevel(pack, state, gameId)`
  selects a session level from the per-game level list using only the child's local progression —
  first level on a fresh start, the lowest **unlocked** level that is not yet mastered, the same level
  again when the most recent play was low-accuracy (review), or the top unlocked level when everything
  is mastered (deepening practice). No randomness, no AI, no network.
- **Mastery model** (`levelMastery`): a level is *mastered* when played at least 3 times with best
  accuracy ≥ 0.9; a *review* is triggered when the most recently completed level's best accuracy is
  below 0.5. Thresholds are named constants, so the rules are explainable and auditable.
- **Explainable copy** (`explainRecommendation`): each recommendation carries a stable machine reason
  (`first` | `next` | `practice` | `review` | `last`) and the Play tab renders a short neutral note
  ("Try level 2", "Warm up on level 1", …).
- **Session wiring**: `app/play/[gameId]` starts every session at the recommended level instead of
  always the first level, with a first-level fallback; level selection stays inside the route's
  existing `startSession` effect.
- **No content-model change**: the engine consumes the existing `ContentPack` and `ProgressionState`
  — no schema bump, no new fields, no unlock-model change, no migrations.

## Capabilities

### New Capabilities

- `adaptive-difficulty`: Pure deterministic level recommendation from performance history — mastery
  thresholds, unlock-bounding, review recovery, recommendation reasons + copy, and play-route wiring.

### Modified Capabilities

- None. `openspec/specs/` contains no main specs yet; this change carries its own delta spec.

## Impact

- **New source**: `src/adaptive/` (rules, mastery, explain + tests); `src/components/` note line in
  the Play tab card rendered from the recommender.
- **Modified source**: `app/play/[gameId].tsx` (session starts at the recommended level),
  `app/(tabs)/play.tsx` (recommendation note on each game card).
- **APIs**: `useContentPack`, `useProgressionStore`, `startSession`, and `GameScreen` untouched.
- **Dependencies**: none added.
- **Tests**: new `src/adaptive/__tests__/` suites (recommendation matrix, mastery thresholds, copy
  determinism) + updated play-route/play-tab suites stay green.
- **Out of scope (later stages)**: monetization (16), notifications (17), analytics SDKs (18),
  performance/security hardening (19), accessibility polish (20), release (21).

## Dependencies

05-content-model-v1 (the `ContentPack` level/question contract), 09-progression-rewards-v1 (the
per-level play/accuracy history in `ProgressionState`), 10-child-profile-v1 (active-child selection),
14-content-management-v1 (the same pack served regardless of bundled/via-remote).