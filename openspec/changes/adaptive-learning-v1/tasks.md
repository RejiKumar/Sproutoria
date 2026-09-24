## Stage 15: adaptive-learning-v1

## 1. Decision engine

- [x] 1.1 `src/adaptive/rules.ts`: exported constants `MASTERY_PLAYS`, `MASTERY_ACCURACY`,
  `REVIEW_ACCURACY`; `levelMastery(state, gameId, levelId)` → `{ plays, bestAccuracy, mastered }`
- [x] 1.2 `src/adaptive/recommend.ts`: `recommendLevel(pack, state, gameId)` implementing the
  decision matrix in design.md (first / review / practice / next / practice-top), unlock-bounded via
  `levelIsUnlocked`, returns `LevelRecommendation | null`
- [x] 1.3 `src/adaptive/explain.ts`: `explainRecommendation(rec)` → stable one-line copy per reason
- [x] 1.4 `src/adaptive/index.ts` barrel re-exporting the public surface

## 2. Tests for the engine

- [x] 2.1 `src/adaptive/__tests__/rules.test.ts`: mastery thresholds (plays + accuracy, partial
  progress, empty state)
- [x] 2.2 `src/adaptive/__tests__/recommend.test.ts`: full decision matrix — fresh start, frontier
  advancement after mastery, low-accuracy review, all-mastered top level, never-recommend-locked,
  determinism (same input → same output)
- [x] 2.3 `src/adaptive/__tests__/explain.test.ts`: copy is stable and references level order + reason

## 3. Wiring

- [x] 3.1 `app/play/[gameId].tsx`: session starts at `recommendLevel(...)` level, falling back to
  `firstLevel(...)`; keep the existing `startSession` effect and all loading/error/empty branches
- [x] 3.2 `app/(tabs)/play.tsx`: render the recommendation note (`testID="recommendation-note"`) on
  each game card from `explainRecommendation`
- [x] 3.3 Existing suites stay green: `play-route.test.tsx`, `play-tab` route tests, `ParentDashboard`

## 4. Gates + evidence

- [x] 4.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`,
  `npm run validate:env -- qa` — all green
- [x] 4.2 `npx openspec validate adaptive-learning-v1 --type change` passes;
  `acceptance-evidence.md` cross-checks every spec scenario to code/tests
- [x] 4.3 No new runtime deps/services; no content-model change; no network calls; child data stays
  minimal (local progression only)

## 5. Acceptance

- [x] 5.1 Confirm by test: deterministic recommendations for every branch, review recovery, mastery
  advancement, bounded-to-unlocked, play route starts at the recommended level
- [x] 5.2 Confirm git status contains only Stage 15 changes on `qa`; `prod` untouched