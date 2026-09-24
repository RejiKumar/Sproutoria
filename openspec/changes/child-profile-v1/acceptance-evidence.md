# Acceptance Evidence — Stage 10: child-profile-v1

## Spec cross-check

### Requirement: Child profile presentation
- **Scenario: Active child shown as a profile card** — `src/components/ChildProfileCard.tsx` renders
  the avatar badge (initial in an id-seeded color), nickname, age band, and the "their world" line
  plus a Start CTA that opens the Play tab (`router.push('/play')`). Covered by
  `src/components/__tests__/ChildProfileCard.test.tsx` (presents avatar/nickname/age band/world,
  fires `onStart`) and `src/app-tests/__tests__/home-tab.test.tsx` (Home renders the card and pushes
  to `/play` on Start; loading and error states retained).
- **Scenario: No active child keeps the setup empty state** — `app/(tabs)/index.tsx` keeps its
  `EmptyState` with the "Open parent area" link when `useActiveChild().profile` is null; covered in
  `home-tab.test.tsx` ("shows an empty setup prompt with a link to the parent area").

### Requirement: Child session scoping
- **Scenario: Session completes with an active child** — `recordResult(result, pack,
  activeChildId)` in `app/play/[gameId].tsx` records only under that child; store test verifies the
  outcome lands on the target child only and nowhere else.
- **Scenario: Sessions isolate per child** — `progressionStore.test.ts` "keeps sibling children
  isolated across repeated sessions" records two sessions for slot0 and one for slot1 and asserts
  slot0 plays/totals (2 plays, 5 stars) separately from slot1 (1 play).
- **Scenario: No active child never writes** — `recordOutcome(..., null)` /
  `recordResult(..., null, ...)` are no-ops; `progressionStore.test.ts` "never writes when no active
  child is provided" and `selectChildProgress(state, null)` returns `emptyProgression()`.
- **Scenario: Legacy anonymous progression is discarded** — the `persist` merge guard accepts only
  `{ progressByChild }`; a persisted `{ progress: {...} }` shared payload is discarded and never
  assigned to a child (`progressionStore.test.ts` "discards legacy non-attributable progress").

### Requirement: Child preferences persist on-device
- **Scenario: Preference survives restart and is per child** — `src/state/preferencesStore.ts`
  (key `wondersprout/preferences/v1`) persists `preferencesByChild` via Zustand `persist` +
  AsyncStorage with no Firestore or network access; `preferencesStore.test.ts` verifies per-child
  sets (slot0 → `world-meadow`, slot1 → `world-pond`) and that a fresh store rehydrates a stored
  selection.
- **Scenario: Unknown preference payloads are normalized** — `preferencesStore.test.ts` "normalizes
  malformed persisted preferences on rehydration" stores `{ selectedWorldId: 42 }` and asserts the
  child falls back to `emptyPreferences()`.

### Requirement: Selected world drives the World tab
- `app/(tabs)/world.tsx` resolves `selectedWorldFor(pack, preferences)` and renders the world's map
  plus the active child's `collectedRewardIds` through the Stage 08 `buildWorldState` contract.
- **Scenario: Known selected world rendered** and **Unknown/unset falls back** —
  `src/child/__tests__/preferences.test.ts` covers known id → that world, unknown/malformed → pack's
  first world, empty pack → null; the pack's default world is used deterministically otherwise.

### Requirement: Avatar presentation is deterministic
- **Scenario: Known avatar id renders its label and initial** — `avatarMeta('sprout-ladybug')` →
  { label: 'Ladybug', initial: 'L' } (`src/child/__tests__/avatars.test.ts`; the card test asserts
  'L' renders).
- **Scenario: Unknown avatar id uses a safe fallback** — `avatarMeta('sprout-unknown')` → the
  neutral { label: 'Buddy', initial: 'B' } (`src/child/__tests__/avatars.test.ts`, and the card test
  renders the 'B' badges).

### Stability note
- Object-returning selectors (`selectChildProgress`, `selectPreferences`) are consumed through
  `useShallow` in `app/(tabs)/index.tsx`, `world.tsx`, `progress.tsx`, and `play.tsx` so every
  snapshot stays stable for React 19 `useSyncExternalStore` (avoids the
  "getSnapshot should be cached / maximum update depth" loop).

### Out-of-scope confirmations (task 4.3)
- No parent dashboard/analytics, no offline sync, no character animation, no content management, no
  adaptive learning, no monetization, no notifications, no Firestore preference/progression writes,
  no new dependencies/assets/env vars.

## Gate table

| Gate | Result |
| --- | --- |
| `npm run typecheck` | Pass (0 errors) |
| `npm run lint` | Pass (0 problems) |
| `npm run format:check` | Pass |
| `npm test` | 216/216 passed (38 suites) |
| `npx expo-doctor` | 21/21 checks passed |
| `npm run validate:env -- qa` | OK (label=qa, project=wondersprout-759a5) |
| `npx openspec validate child-profile-v1 --type change` | Valid |

## Acceptance (task 5)

- **Per-child isolation**: `progressionStore.test.ts` records target child only; legacy `{ progress }`
  payloads are discarded; sibling children never share progression.
- **Preferences survive restart**: `preferencesStore.test.ts` and the store rehydration tests
  restore per-child values from the AsyncStorage mock after a simulated restart.
- **Git**: only Stage 10 changes staged on `qa`; `prod` untouched (`cbda80f`).

## Result

Stage 10 (child-profile-v1) is complete and committed on `qa`. All gates green,
`openspec validate` valid, no later-stage scope introduced.