## Stage 10: child-profile-v1

## 1. Child Domain

- [x] 1.1 `src/child/avatars.ts`: curated `AvatarId` metadata (label + initial per id) and
  `avatarMeta` with a neutral fallback for unknown ids
- [x] 1.2 `src/child/preferences.ts`: `ChildPreferences`, `emptyPreferences`, `normalizePreferences`
  (safe defaults), and `selectedWorldFor(pack, preferences)` (known id -> that world; else first;
  empty -> null)
- [x] 1.3 `src/child/index.ts` re-exports; unit-test avatars and preferences (labels, fallback,
  normalization, world resolution incl. unknown/unset/multiple/empty)

## 2. Per-Child Stores

- [x] 2.1 Rework `src/state/progressionStore.ts`: `progressByChild`, `recordOutcome(outcome, pack,
  childId)` / `recordResult(result, pack, childId?, completedAt?)` writing only under `childId`
  (missing id = no-op), `selectChildProgress` (null/missing -> empty), `hasCollectedReward(state,
  childId, rewardId)`; keep key `wondersprout/progression/v1`
- [x] 2.2 Migration guard: merge accepts only `{ progressByChild }`; legacy `{ progress }` shared
  payload is discarded, never assigned to a child
- [x] 2.3 `src/state/preferencesStore.ts`: `preferencesByChild`, `setSelectedWorld(childId,
  worldId|null)`, `selectPreferences`; persist under `wondersprout/preferences/v1`; unit-test both
  stores (isolation, persistence round-trip, normalization, legacy discard)

## 3. Presentation + Wiring

- [x] 3.1 `src/components/ChildProfileCard.tsx`: avatar badge (initial, id-seeded color), nickname,
  age band, "their world" line, start CTA; component test (renders + fires onStart)
- [x] 3.2 Rework `app/(tabs)/index.tsx` to present the child profile card (keep loading/error/empty +
  parent link); update `home-tab.test.tsx`
- [x] 3.3 Play route passes the active child id into `recordResult`; update `play-route.test.tsx`
- [x] 3.4 World tab renders `selectedWorldFor` + the active child's collected rewards; Progress and
  Play tabs read `selectChildProgress`; update/add tests
- [x] 3.5 `app/parent.tsx` child-list badge uses `avatarMeta` for consistent presentation

## 4. Gates + Evidence

- [x] 4.1 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`,
  `npx expo-doctor`, `npm run validate:env -- qa`, `openspec validate child-profile-v1`; fix findings
- [x] 4.2 Update README (Stage 10 section) and write `acceptance-evidence.md` (spec cross-check +
  gate table)
- [x] 4.3 Confirm no later-stage scope (no dashboard analysis, offline sync, character animation,
  content management, adaptive learning, monetization; no Firestore preference/progression writes; no
  new deps/assets/env)

## 5. Acceptance

- [x] 5.1 Confirm per-child isolation by test (records target only that child; legacy payload
  discarded) and preferences survive a simulated restart
- [x] 5.2 Confirm git status only Stage 10 changes on `qa`, prod untouched