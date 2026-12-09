# Acceptance evidence — Stage 08: world-building-v1

Branches: **qa** (implementation), **prod** unchanged. Change docs validated with
`npx openspec validate world-building-v1 --type change` → **valid**.

## Spec scenario cross-check

| Requirement | Scenario | Evidence |
| ----------- | -------- | -------- |
| World content is data-driven with zones and items | A world's zones and items are derived from the pack | `src/world/world.ts` (`zonesForWorld`, `itemsByZone`, `buildWorldState`); seed pack at `src/data/bundled/content-pack.json` (`0.2.0`) carries `world-wondersprout` with zones meadow/garden/pond and 10 items; World tab renders via `app/(tabs)/world.tsx` → `WorldMap`. Verified by `src/world/__tests__/world.test.ts` + `src/data/__tests__/bundled.test.ts` ("carries a world with zones and reward-linked items"). |
| World content is data-driven with zones and items | Reward-linked items are validated | `validateContentPack` rejects `unlockRewardId` not present in `rewards` (`src/data/model/validate.ts`); `src/data/model/__tests__/validate.test.ts` "rejects an item referencing an unknown reward" / "accepts an item whose unlock reward exists" / "rejects an item zone or emblem that is present but empty". Bundled pack passes `provider.validate() === { ok: true, errors: [] }`. |
| Earned rewards unlock items in-memory | Completing a level places its rewards in the world | `app/play/[gameId].tsx` wraps `submitAnswer` and calls `collectResultRewards(result, collectRewards)` on completion; `src/state/worldStore.ts` stores collected ids in a non-persisted Zustand slice. `src/state/__tests__/worldStore.test.ts` "collects reward ids from a completed session result" / "does nothing when the result is missing or has no rewards". |
| Earned rewards unlock items in-memory | Locked vs unlocked rendering | `WorldMap` tiles render locked items as muted placeholders (`item_name (locked)` accessibility label) and earned items with glyph + accent; `buildWorldState` marks `locked = unlockRewardId != null && !collected`. Verified by `src/components/__tests__/WorldMap.test.tsx` and `src/world/__tests__/world.test.ts`. |
| World tab preserves loading/empty/error/retry states | No world leaves the empty state intact | `app/(tabs)/world.tsx` returns the existing "Worlds are on their way" empty state when `pack.worlds[0]` is absent; pending → `LoadingState`, error → `ErrorState` with retry → `refetch()`, unchanged from Stage 03/05 wiring. |
| Question options reset between questions | Selection does not leak to the next question | `GameScreen.tsx` renders `QuestionOptions` keyed by `question.id`. `src/components/__tests__/GameScreen.test.tsx` "resets option state when the session advances to the next question" (selects an option on question A, rerenders question B, asserts submit is disabled and A's selection is gone). |

## Gate results

| Gate | Command | Result |
| ---- | ------- | ------ |
| TypeScript | `npm run typecheck` | clean |
| ESLint | `npm run lint` | 0 problems |
| Prettier | `npm run format:check` | all files formatted |
| Jest | `npm test` | 31 suites, 179 tests, all pass |
| expo-doctor | `npx expo-doctor` | 21/21 checks passed |
| Env validation | `npm run validate:env -- qa` | OK (label=qa, project=wondersprout-759a5) |
| OpenSpec | `npx openspec validate world-building-v1 --type change` | valid |
| Contents | — | typecheck/lint/format/test ran without `expo export` or device builds; typed-route file unchanged (template `/play/${string}` form intact) |

## Scope boundaries honored (Stage 01 AGENTS)

- No persistence (progression/reward persistence is Stage 09) — `worldStore` is intentionally
  non-persisted and resets on restart.
- No Firestore reads/writes, no network calls, no AI calls, no new backend.
- No new dependencies, env vars, or assets.
- World-building is authored content + derived in-memory state; no Skia/Rive map, no
  characters/achievements wiring, no child-profile linkage (later stages).
- The question-options reset fix corrects a Stage 07 latent bug exercised by multi-question
  sessions; it changes no engine rules or content contracts.
- `meta.version` bumped to `0.2.0` / `packName` `wondersprout-seed-v2` per the Stage 07 design rule
  that any stage editing the pack bumps the version; all pack edits are additive.