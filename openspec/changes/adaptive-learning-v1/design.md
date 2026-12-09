# Design: adaptive-learning-v1

## Decision 1 — Pure engine, no new state

Adaptation is a pure function of `(ContentPack, ProgressionState, gameId)`; nothing is stored,
learned, or sent anywhere. All session behavior stays on-device (roadmap requirement 7), and the
engine adds no store, migration, or cloud round-trip. The per-level accuracy/plays history already
exists in `ProgressionState.games[gameId].levels[levelId]` from Stage 09, so the decision is fully
deterministic and offline-capable.

## Decision 2 — Mastery + review thresholds as named constants

- `MASTERY_PLAYS = 3` — a level must be completed at least 3 times.
- `MASTERY_ACCURACY = 0.9` — best accuracy must be ≥ 0.9 (matches the 3-star band in
  `starsForAccuracy`).
- `REVIEW_ACCURACY = 0.5` — below this on the most recent play, the same level is recommended for
  gentle review.

These are exported constants so the rule is explainable in code, tests, and dashboards. All are
age-appropriate and bounded: the engine never recommends a locked level, never skips a level, and
never recommends a level outside the child's own game.

## Decision 3 — Recommendation algorithm (decision matrix)

```
levels = levelsForGame(pack, gameId) sorted by order
if levels empty                         -> null
if no game plays                        -> { first, reason:'first' }
mostRecent = level with max lastCompletedAt
if mostRecent.bestAccuracy < 0.5        -> { mostRecent, reason:'review' }
frontier = lowest unlocked level where !mastered
if frontier                            -> { frontier, reason: frontier.plays>0 ? 'practice' : 'next' }
otherwise                              -> { highest unlocked, reason:'practice' }
```

Unlock-bounding is enforced by `levelIsUnlocked` (Stage 09), so a level locked behind an unplayed
predecessor can never be recommended. When all levels are mastered, the top level is re-recommended
(`practice`) — no behavior outside the content's reach.

`reason` is a stable machine label; `explainRecommendation` maps it to copy.

## Decision 4 — Explainable, child-safe copy

`explainRecommendation(rec)` returns one line, e.g. `Try level 2.`, `Warm up on level 1.`,
`Great practice on level 3.` The Play tab renders it as a caption (`testID="recommendation-note"`)
under the level count. The parent dashboard keeps its existing `recommendationsFor` recommendations —
no change to parent-facing data.

## Decision 5 — Route wiring, no session-shape change

`app/play/[gameId]` swaps `firstLevel(...)` for `recommendLevel(...)` inside the existing
`useEffect`, keeping `startSession({ game, level, questions, rewards })` and every loading/error/empty
branch. `GameScreen`, `playSessionStore`, scoring, rewards, and unlocks are untouched. Existing
`play-route.test.tsx` mocks the pack with a single level, so its assertions still hold (fresh
progression → first level).

## Consequences

- **Positive**: deterministic, fully unit-tested, zero infra/cost, no new deps, offline-first, no
  content-schema change, child data minimal (per-level plays/accuracy only).
- **Negative**: difficulty is coarse (per-level, not per-question) — acceptable for seed content with
  2 levels per game; adaptive heuristics live in one small module so a later stage can extend them.
- **Out of scope**: AI/remote recommendations (explicit non-goal), per-question difficulty fields,
  new content-model fields.