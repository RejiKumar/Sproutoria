## Stage 11: parent-dashboard-v1

## 1. Bounded Session Log (Store Extension)

- [ ] 1.1 `src/progression/types.ts`: add `PrSession` (`gameId`, `gameName`, `stars`, `xp`,
  `completedAt`) and `sessions: PrSession[]` to `ProgressionState`; `emptyProgression` defaults to `[]`
- [ ] 1.2 `src/progression/rules.ts`: `applySessionOutcome` appends a session entry (game name from
  pack, stars, XP, completed time) keeping only the most recent `MAX_SESSION_LOG`; export a sane cap
- [ ] 1.3 `src/state/progressionStore.ts`: hydration guard defaults malformed/missing `sessions` to an
  empty bounded list; keep key/version unchanged
- [ ] 1.4 Tests: reducer appends/caps and store hydrates empty/malformed `sessions` safely

## 2. Dashboard Domain (`src/dashboard/`)

- [ ] 2.1 Pure summary derivations: `childSummary` (totals, plays, session count, recent sessions),
  `skillsPracticed` (name/plays/accuracy from `correct/total`), `gamesCompleted` (plays, best stars,
  completed level count, XP per game)
- [ ] 2.2 `weeklyActivity(progress, now)`: last-7-day buckets (sessions, XP) with stable day labels
  and peak for bar scaling; older sessions excluded
- [ ] 2.3 `recommendationsFor(pack, progress)`: up to three deterministic, deduped suggestions (first
  unplayed game, least-practiced skill, next uncompleted level); stable order; satisfied state when
  everything is done
- [ ] 2.4 `worldProgressFor(pack, progress)`: per world `placedCount/totalCount` via Stage 08
  `buildWorldState` plus pack-wide collected vs total rewards
- [ ] 2.5 `src/dashboard/index.ts` re-exports; unit tests for all functions (empty/boundary/multi-child
  cases, injected `now` for trends)

## 3. Presentation + Wiring

- [ ] 3.1 `src/components/ParentDashboard.tsx`: per-child sections (activity, skills, games, trends,
  recommendations, world progress) over `Card`/`Text`/`AvatarBadge`; props-injected; "no children yet",
  "no activity yet", and satisfied-recommendation states
- [ ] 3.2 Component test (render per-child summary, empty states, satisfied state)
- [ ] 3.3 `app/parent.tsx`: render `<ParentDashboard>` inside the gated parent area above child
  management, supplying `useChildProfiles`/`useProgressionStore`/`useContentPack` data; keep profile
  CRUD and sign-out intact
- [ ] 3.4 Route/app test: `parent-route.test.tsx` renders the dashboard behind the gate and verifies
  no progression mutation

## 4. Gates + Evidence

- [ ] 4.1 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`,
  `npx expo-doctor`, `npm run validate:env -- qa`, `openspec validate parent-dashboard-v1`; fix findings
- [ ] 4.2 Update README (Stage 11 section) and write `acceptance-evidence.md` (spec cross-check +
  gate table)
- [ ] 4.3 Confirm no later-stage scope (no offline sync, animation, content management, adaptive
  learning, monetization, notifications, analytics SDKs; dashboard is read-only; no new
  deps/assets/env/Firestore writes)

## 5. Acceptance

- [ ] 5.1 Confirm by test: session log bounded; trends deterministic under injected `now`;
  recommendations capped/deduplicated; dashboard never writes; persisted payloads with no/malformed
  `sessions` hydrate safely
- [ ] 5.2 Confirm git status only Stage 11 changes on `qa`, prod untouched