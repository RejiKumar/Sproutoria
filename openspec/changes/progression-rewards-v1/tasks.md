## Stage 09: progression-rewards-v1

## 1. Progression Domain

- [x] 1.1 Define `src/progression/types.ts`: `PrLevelProgress`, `PrGameProgress`, `PrSkillPractice`, `ProgressionState`, `SessionOutcome`
- [x] 1.2 Implement `src/progression/rules.ts`: `starsForAccuracy`, `xpForOutcome`, `applySessionOutcome(state, outcome, pack)` pure reducer (bests, totals, rewards merge, skill practice, achievements recompute), plus `outcomeFromResult(result, rewardedIds)` adapter
- [x] 1.3 Implement `src/progression/unlocks.ts` + `src/progression/achievements.ts`: `levelIsUnlocked`, `unlockedLevelCount`, `achievementsEarned` with the four key predicates
- [x] 1.4 `src/progression/index.ts` re-exports; unit-test all of the above (bests, accumulate-only, idempotent reward merge, star bands, XP formula, unlock chaining, achievement predicates, unknown keys never satisfied)

## 2. Persisted Store

- [x] 2.1 Create `src/state/progressionStore.ts` (Zustand `persist` + AsyncStorage key `wondersprout/progression/v1`, `partialize` progression only): `progress`, `isHydrated`, `recordOutcome(outcome, pack)`
- [x] 2.2 Add AsyncStorage mock to `jest.setup.js`; unit-test store persistence/merge behavior and hydration flag
- [x] 2.3 Remove `src/state/worldStore.ts` and its test; move `collectResultRewards` behavior into `recordOutcome`

## 3. Content + UI Wiring

- [x] 3.1 Author four achievements in `content-pack.json` (keys `first-play`, `first-reward`, `star-perfect`, `explorer`); bump `meta.version` → `0.3.0` and `packName` → `wondersprout-seed-v3`; update `bundled.test.ts` + `hooks.test.tsx`
- [x] 3.2 `app/play/[gameId].tsx` records the session result via `recordOutcome`; world tab reads `collectedRewardIds` from `useProgressionStore`
- [x] 3.3 Rewrite `app/(tabs)/progress.tsx`: loading until hydrated, XP/stars totals, per-game best stars + plays, achievements earned/locked, per-skill practice, zero-plays empty message
- [x] 3.4 Play tab shows each game's unlocked-levels caption
- [x] 3.5 Component/hook tests for Progress tab (loading→content, empty state) and world tab (renders from persisted store)

## 4. Gates + Evidence

- [x] 4.1 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`, `npm run validate:env -- qa`, `openspec validate progression-rewards-v1`; fix all findings
- [x] 4.2 Update README (Stage 09 section) and write `acceptance-evidence.md` (spec cross-check + gate table)
- [x] 4.3 Confirm no later-stage scope (no per-child scoping, no Firestore writes, no new deps/assets/env, no dashboard/offline/adaptive)

## 5. Acceptance

- [x] 5.1 Confirm progress persists across restarts by design (AsyncStorage) and unlock rules are deterministic (pure tests)
- [x] 5.2 Confirm git status only Stage 09 changes on `qa`, prod untouched