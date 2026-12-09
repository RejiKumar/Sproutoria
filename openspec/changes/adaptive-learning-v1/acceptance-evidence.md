## Acceptance Evidence — adaptive-learning-v1

Cross-check of every scenario in the `adaptive-difficulty` spec against the implemented code, plus
gate results.

### `adaptive-difficulty` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Deterministic level recommendation — pure `recommendLevel(pack, state, gameId)` | `src/adaptive/recommend.ts` — pure function over content + progression; no randomness, no network, no state mutation. Tests: `src/adaptive/__tests__/recommend.test.ts`. |
| — fresh child starts at the first level | `game.plays === 0` → `{ level: levels[0], reason: 'first' }`. Test: `recommends the first level with reason first on a fresh start`. |
| — unmastered frontier level is selected | Iterates unlocked levels in order for the first `!mastered`; played → `practice`, never played → `next`. Tests: `recommends the unmastered frontier level as practice`, `recommends a played-but-unmastered frontier level as practice`. |
| — mastered level advances to the next level | After `levelMastery` (≥`MASTERY_PLAYS` plays + `bestAccuracy ≥ MASTERY_ACCURACY`), the next level is unlocked via `levelIsUnlocked` and returned with `reason: 'next'`. Test: `advances to the next level once the current level is mastered`. |
| — everything mastered stays on the top level | All-unlocked-mastered branch reverses the level list and returns the highest unlocked level with `reason: 'practice'`. Test: `recommends the top unlocked level when everything is mastered`. |
| — recommendation never exceeds the unlock frontier | Every candidate level is gated by `levelIsUnlocked`; the frontier loop `continue`s past locked levels. Test: `never recommends a locked level` (only `level-2` selected while `level-3` is locked). |
| Low-accuracy review recovery — recent low accuracy keeps the level for review | `mostRecentlyCompleted` (max `lastCompletedAt`) with `bestAccuracy < REVIEW_ACCURACY` → `{ level: recent, reason: 'review' }`, checked before the mastery frontier. Test: `keeps the most recent low-accuracy level for review regardless of the frontier`. |
| — review ends once accuracy recovers | Below-threshold check is per `bestAccuracy`; a recovered level (`≥ REVIEW_ACCURACY`) falls through to the frontier. Test: `ends review once the recent level recovers accuracy`. Review reasons never pick a locked level — the recent level was completed, hence unlocked. |
| Explainable mastery and copy — deterministic mastery thresholds | `levelMastery` (`src/adaptive/rules.ts`) returns `{ plays, bestAccuracy, mastered }`; `mastered = plays ≥ 3 && bestAccuracy ≥ 0.9`. Tests: `rules.test.ts` (unplayed, below-play, below-accuracy, exact-threshold). |
| — recommendation copy is stable | `explainRecommendation` (`src/adaptive/explain.ts`) maps each reason to one fixed line referencing only the level order. Tests: `explain.test.ts` (per-reason copy, determinism). |
| — Play tab renders the recommendation note | `app/(tabs)/play.tsx` renders `explainRecommendation(...)` under the level count with `testID="recommendation-note"`. Test: `src/app-tests/__tests__/play-tab.test.tsx` (`Start at level 1.`). |
| Sessions use the recommended level — play route starts at the recommended level | `app/play/[gameId].tsx` effect resolves `recommendLevel(contentPack.data, progress, gameId)?.level ?? firstLevel(...)` and keeps the existing `startSession({ game, level, questions, rewards })`. Test: `src/app-tests/__tests__/play-route.test.tsx` (fresh progression → first level, `startSession` fired once, question rendered). |

### Supporting fix

`selectChildProgress` (`src/state/progressionStore.ts`) now returns a stable module-level empty
progression instead of a fresh `emptyProgression()` per call — `useShallow` requires a cached
snapshot for `useSyncExternalStore`. Without it, `useSyncExternalStore` reports an infinite-loop shift
once the Play route started subscribing to progression (the same pattern `app/(tabs)/play.tsx`
already used).

### Gates

| Gate | Result |
| ---- | ------ |
| `npm run typecheck` | pass |
| `npm run lint` | pass (0 problems) |
| `npm run format:check` | pass |
| `npm test` | 65 suites / 368 tests pass |
| `npx expo-doctor` | 21/21 checks pass |
| `npm run validate:env -- qa` | OK (label=qa) |
| `npx openspec validate adaptive-learning-v1 --type change` | pass |
| New runtime deps / services | none |
| Cost guardrails | unchanged — pure on-device computation, no network calls, no new services |
| Domain layering | adaptation reads existing `ProgressionState` via `selectChildProgress`; content still flows through the `@/data` facade; no content-schema change, no migrations