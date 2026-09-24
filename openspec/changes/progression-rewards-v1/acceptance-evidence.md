# Acceptance Evidence — Stage 09: progression-rewards-v1

## Spec cross-check

### Requirement: Completed session outcomes persist on-device
- **Scenario: Recording a completed session updates bests and totals** — `applySessionOutcome`
  (pure reducer, `src/progression/rules.ts`) updates game/level bests, adds XP/star earnings to
  totals, and stores `lastCompletedAt`; the play route calls `recordResult`, which persists the
  merged state through Zustand `persist` + AsyncStorage (key `wondersprout/progression/v1`), so the
  change survives a restart. Covered by `src/progression/__tests__/rules.test.ts` (best/totals
  update) and `src/state/__tests__/progressionStore.test.ts` (persist round-trip).
- **Scenario: Repeat plays keep the best and accumulate totals** — the reducer only raises bests
  (`rules.test.ts` "keeps bests when a later play scores lower but accumulates plays and totals").

### Requirement: Reward and XP calculations are deterministic and pure
- **Star bands** — `starsForAccuracy`: ≥ 0.9 → 3, ≥ 0.5 → 2, else 1; tested exactly.
- **XP formula** — `xpForOutcome` = `score + correct * 5 + rewardedIds.length * 15`; tested exactly.

### Requirement: Collected rewards are persisted and drive the world
- `collectedRewardIds` live in persisted `ProgressionState`, merged idempotently on record
  (`rules.test.ts` dedupe case, store persistence test). The World tab derives placements via the
  Stage 08 `buildWorldState` contract against the persisted store instead of the removed
  in-memory `worldStore`.

### Requirement: Level unlocks and achievements are deterministic
- `levelIsUnlocked`: first level always unlocked; later levels only when the immediately previous
  level has ≥ 1 completed play (`unlocks.test.ts` chain coverage).
- `achievementsEarned` maps the four fixed keys with pure predicates; unknown keys never satisfy
  (`rules.test.ts` achievement cases; explorer only after every game is played).

### Requirement: Progress tab surfaces progression with loading/empty states
- `app/(tabs)/progress.tsx` shows `LoadingState` until `isHydrated`; then totals, per-game stars,
  achievements earned vs locked, per-skill practice — and a "Play your first game" empty message at
  zero plays. Covered by `src/components/__tests__/ProgressTab.test.tsx` (loading → content, empty
  state, earned achievements + stars after play).

### Requirement: World tab consumes persisted collected rewards
- `app/(tabs)/world.tsx` reads `collectedRewardIds` from `useProgressionStore`; `worldStore.ts` and
  its test were deleted (task 2.3).

### Out-of-scope confirmations (task 4.3)
- No per-child profile scoping, no Firestore writes, no new dependencies/assets/env vars, no parent
  dashboard, no offline sync, no adaptive learning, no monetization, no notifications.

## Gate table

| Gate | Result |
| --- | --- |
| `npm run typecheck` | Pass (0 errors) |
| `npm run lint` | Pass (0 problems) |
| `npm run format:check` | Pass |
| `npm test` | 190/190 passed (34 suites) |
| `npx expo-doctor` | 21/21 checks passed |
| `npm run validate:env -- qa` | OK (label=qa, project=wondersprout-759a5) |
| `npx openspec validate progression-rewards-v1 --type change` | Valid |

## Acceptance (task 5)

- **Persistence**: `progressionStore.test.ts` verifies a recorded progress survives a simulated
  restart (fresh store hydrating from the AsyncStorage mock) and that `isHydrated` flips true.
- **Deterministic unlock rules**: pure tests over `unlocks.ts`/`achievements.ts` confirm the
  previous-level-completed chain and fixed achievement predicates.
- **Git**: only Stage 09 changes staged on `qa`; `prod` untouched (`cbda80f`).

## Result

Stage 09 (progression-rewards-v1) is complete and committed on `qa`. All gates green,
`openspec validate` valid, no later-stage scope introduced.