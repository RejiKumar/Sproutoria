## Stage 08: world-building-v1

- [x] 1.1 Author user a `worlds` entry and ~8–12 `items` in `src/data/bundled/content-pack.json` (3 zones, pack-ordered), a subset declaring `unlockRewardId` pointing at existing rewards; keep `kind` author-visible; bump `meta.version` to `0.2.0` and `packName` to `wondersprout-seed-v2`
- [x] 1.2 Add optional `zone`/`emblem`/`unlockRewardId` to `WorldItemDefinition` in `src/data/model/content.ts`
- [x] 1.3 Add validator rule: world item with an `unlockRewardId` that is not in `rewards` → typed error; `zone`/`emblem` present must be a non-empty string; unit-test both accept and reject paths

## 2. World Logic + Store

- [x] 2.1 Implement `src/world/world.ts` with `zonesForWorld`, `itemsByZone`, `buildWorldState(pack, worldId, collectedRewardIds)` → `{ zones, placedCount, totalCount }` with per-tile `locked`, and `rewardsUsedByWorld`; index re-export
- [x] 2.2 Unit-test world helpers (zone order, item order, locked/unlocked derivation, counts, world with no items, rewardsUsedByWorld)
- [x] 2.3 Create `src/state/worldStore.ts` (Zustand, non-persisted): `collectedRewardIds`, `collectRewards` (union), `hasReward`; unit-test transitions

## 3. UI + Wiring

- [x] 3.1 Create `src/components/WorldMap.tsx` (design system only): world name, "M of N placed", zone cards with tile badges (locked muted `?`; unlocked emblem + accent)
- [x] 3.2 Rework `app/(tabs)/world.tsx`: keep pending/error/empty states; when a world exists render `WorldMap` from pack + store, then existing game cards
- [x] 3.3 Component-test `WorldMap` (zones/tiles/locked vs unlocked/count); world-tab tests for empty-with-no-world and render-with-world
- [x] 3.4 `app/play/[gameId].tsx` records completed rewards into `worldStore` (via `submitAnswer` result); route-level test asserts `collectRewards` runs with the resolved reward ids

## 4. Question Reset Fix + Gates

- [x] 4.1 Key `QuestionOptions` by `question.id` in `GameScreen.tsx`; add a game-screen test that selection state resets when the question changes
- [x] 4.2 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`, `npm run validate:env -- qa`; fix all findings
- [x] 4.3 Update README with the Stage 08 world-building description; cross-check every spec scenario and record acceptance evidence (`acceptance-evidence.md`)

## 5. Acceptance Verification

- [x] 5.1 Confirm no later-stage scope was introduced (no persistence, no Firestore, no child-profile linkage, no Skia/Rive map, no characters/achievements wiring, no new deps/assets/env)
- [x] 5.2 Confirm git status reflects only Stage 08 changes on `qa`, prod untouched