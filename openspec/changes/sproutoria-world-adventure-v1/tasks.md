# Tasks: Sproutoria world and adventure architecture

Ordered by dependency. Each stage is additive, independently shippable on `qa`, and committed locally.
No push, no merge, no release.

## 1. Brand foundation

- [x] 1.1 Add `src/theme/brand.ts` exporting the product name, tagline, and the wordmark, with unit
  tests asserting the exported values.
- [x] 1.2 Add the Sproutoria brand palette and world surface roles as tokens; extend the token test to
  cover the new roles and assert no screen hard-codes a brand colour.
- [x] 1.3 Render the product name and tagline from the brand source in the app header and any splash or
  launch surface; add a test asserting no screen hard-codes a competing name.
- [x] 1.4 Update `README.md` and `AGENTS.md` to name Sproutoria as the visible product while keeping
  `com.wondersprout.app`, `wondersprout-759a5`, and the storage prefix documented as unchanged.

Notes: `brand.ts` is the single source; `BrandMark` renders it and uses the compact wordmark in narrow
slots so no surface needs an ellipsis. The world roles are `placeDormant/placeGrowing/placeFlourished`,
`growth/discovery/creation`, and `lockedSurface/gatedSurface`; `placeSurfaceColor` throws on an
undeclared stage rather than resolving to nothing. `brand-sources.test.ts` scans bundle sources
(ignoring comments) and fails on a hard-coded product name, a hard-coded brand hex, or drift in the
package id, Firebase project id, or storage prefix. It found four real cases, now fixed: the parent
gate title, the sign-in title, and the Gemini authoring prompt and response-schema descriptions.

## 2. Navigation shell to WORLD / DISCOVER / ME

- [x] 2.1 Replace the four child tabs with three: `world.tsx`, `discover.tsx`, `me.tsx`. Set the launch
  route to WORLD.
- [x] 2.2 Fold the old Play tab's browse function into DISCOVER (chapters and adventures) and the old
  Progress tab's content into a section of ME, preserving their loading, empty, and error states.
- [x] 2.3 Keep the play route reachable as a pushed route from a world location and from an adventure
  stage; keep the parent gate route untouched.
- [x] 2.4 Add a test asserting exactly three child tabs exist, that none is labelled Home or Play, and
  that the launch route is WORLD.

Notes: `git mv` preserved the history of the folded screens, so DISCOVER and ME read as renames rather
than new files. The old Home tab was deleted outright: its "continue where you left off" and
per-game list are already the world's `AdventurePath`, which is the argument for collapsing the shell
in the first place. The world header's menu button now routes to `/discover`; the play route itself is
unchanged and still pushed from a world node. `ME` gained a profile card (avatar, nickname, age band,
stars, badges) with an explicit no-profile state, and the age band is rendered from the real
`early | middle | late` union rather than invented ages. Chapter grouping inside DISCOVER waits for
stage 3, which is what gives it something to list.

## 3. Chapters and world locations in the content model

- [x] 3.1 Add optional `ChapterDefinition` and `LocationDefinition` types to `src/data/model/content.ts`.
- [x] 3.2 Add optional `locations` and `chapters` collections to `ContentPack` and record their presence
  in the pack version.
- [x] 3.3 Extend `src/data/model/validate.ts` to validate the new collections, reject malformed items and
  unresolvable references, and keep validating pre-existing packs unchanged.
- [x] 3.4 Add `chapterForLevel`, `chaptersForGame`, and `locationForGame` as pure derived functions over
  existing level order; verify a 100-level game yields a bounded chapter list and a partial trailing
  chapter is marked as the finale.
- [x] 3.5 Add the five canonical locations to `src/data/bundled/content-pack.json` and map the five
  existing games to them, preserving all 101 question ids.
- [x] 3.6 Add validation, derivation, and backward-compatibility tests.

Notes: **Locations are bound to skills, not to games**, per the resolved decision. `LocationDefinition`
carries a `skillId`, and `locationForGame` resolves through the game's *primary* skill
(`primarySkillKeyOf` reads `skills[].key` out of the pack rather than inferring a key from an id
string). This matters for Pattern Builder, which declares `logic` then `creativity`: it resolves to
Puzzle Peaks, and a test reverses the `locations` array to prove the answer cannot depend on array
order. The canonical mapping is numeracy -> Number Village, reading -> Story Forest, science ->
Discovery Lab, logic -> Puzzle Peaks, creativity -> Creation Garden.

`chaptersForGame` prefers authored chapters and falls back to size-based grouping, so a game that
declares no chapters still gets chapters. Two behaviours the tests pin down: a game with **no levels
returns no chapters even if it authored them** (returning empty chapter lists would advertise progress
the child can never make), and a chapter order tie breaks on id so the listing is always total.

Validation rejects rather than ignores. `locations` and `chapters` are only shape-checked when declared,
so a pre-existing pack still validates; but a declared-and-malformed collection fails, and two locations
claiming one skill is an error because "which place does this practice develop" would otherwise be
ambiguous. Duplicate ids across sections are reported once, not twice.

`content-pack.json` moved to `0.5.0`. All 101 question ids, all 60 levels, and every other collection are
**byte-identical** to `0.4.0`; only `meta.version` and the two new collections changed. Alongside the new
tests, five existing suites that hard-coded `0.4.0` were corrected; two of them
(`refresh.test.ts`, `service.test.ts`) now derive versions relative to the bundled pack, so a future
content bump will not silently invalidate them again.

**Chapter coverage is an enforced invariant, and the authoring tool upholds it.** Because
`chaptersForGame` prefers authored chapters, a level the authored ranges miss would be invisible in the
adventure path — finished, with nothing to advance to. The validator therefore rejects authored
chapters that do not cover every level of their game, that overlap an order range, or whose range
matches no real level. `--up-to 100` initially failed on all five games as a result, which is the check
working: `extendPackLevels` now appends size-based chapters to close the gap past a game's last
authored chapter and moves an existing `isFinale` onto the last appended chapter, since two finales in
one game are invalid. The CLI reports the chapter count it added alongside the level count.

## 4. World state and level lifecycle

- [x] 4.1 Extend `LevelAccess` in `src/progression/levelGate.ts` with `in-progress` and `mastered`; make
  `levelAccess()` total over the session lifecycle and keep its existing free/unlocked/gated/locked
  rules.
- [x] 4.2 Extend `src/world/world.ts` to derive location development from persisted progression and
  authored locations, with no in-memory world store.
- [x] 4.3 Move `app/(tabs)/progress.tsx` off its local resource read onto the shared
  `worldResources()` selector so world and progress cannot disagree.
- [x] 4.4 Replace the World screen's caption-matching with the `levelAccess` value; add per-game and
  unlock-action tests.
- [x] 4.5 Give every world and progress surface explicit loading, empty, and error states with tests.

Notes on 4.1–4.5:

`LevelAccess` now has six members and `levelAccess()` is total: `free`, `in-progress`, `mastered`,
`unlocked`, `gated`, `locked`. `isPlayableAccess`, `levelIsInProgress`, and `inProgressLevelIds` were
added alongside it, and `levelIsAccessible` keeps free, in-progress, mastered, and unlocked levels
playable so a child can always return to something they started.

Two access decisions were made explicit. First, `startedLevelIds` is *persisted*: the world derives
its state from persisted progression, so an in-memory-only start would make `in-progress`
unobservable after a relaunch and silently drop the child back to `free`. Starting a level appends no
session row, because nothing has been played yet. Second, `markStarted` is idempotent — re-opening a
level queues no second write.

Location growth counts every game that practises a place's skill, not only its primary one, so
Pattern Builder grows both Puzzle Peaks and Creation Garden. Place totals therefore overlap and
exceed the 60 bundled levels (12 / 12 / 12 / 24 / 12). `locationForGame` still resolves a game's
home place through its primary skill, so a game has exactly one home while every place it practises
shows growth.

Reward levels past the free limit open through one provider-neutral action: the parent's
`RewardLevelsSection` writes `rewardedUnlocks` via `recordUnlock`, listing only the levels a child is
actually waiting on (`gated` plus already-unlocked) rather than every level past the free limit. No ad
provider exists, so this is not rewarded-ad behaviour and production ads stay disabled. `recordUnlock`
is durable and idempotent and, like `markStarted`, appends no session row. Pressing a gated node on
WORLD no longer navigates to a different level; it renders `world-gate-notice` explaining that a
parent unlocks it.

Test coverage added: eight lifecycle tests in `src/progression/__tests__/levelGate.test.ts`, unlock
rules in `src/progression/__tests__/unlocks.test.ts`, store persistence in
`src/state/__tests__/progressionStore.test.ts` (including a cold-restart assertion that an
interrupted level still reports `in-progress`), per-game/loading/empty/error/gate coverage in
`src/app-tests/__tests__/world-tab.test.tsx`, the parent unlock action in
`src/app-tests/__tests__/parent-route.test.tsx`, and ME error/empty coverage in
`src/components/__tests__/MeTab.test.tsx`.

Verified: 107 suites / 858 tests, typecheck, lint, format, QA env validation, security audit,
OpenSpec 23/23, and a content dry run to level 12.

Remaining gaps carried forward:

- Answer layout has no rendering test.
- The play route's `requestedForRef` guard prevents a duplicate `startSession` for the same
  `gameId:level`, but the ref resets on navigation rather than on store hydration.
- The adventure engine is complete but has no store, screen, or entry point yet; an adventure cannot be
  reached from WORLD or DISCOVER until a later stage builds that surface.
- No authored adventures ship in the bundled pack. The content model and its validation are in place, so
  adding one is a data-only change.

## 5. Adventure engine over the existing game engine

- [x] 5.1 Add `AdventureRunner` in `src/adventure/` as a pure state-machine reducer over `start`,
  `stage-start`, `awaiting-answers`, `stage-complete`, `finale`, and `complete`.
- [x] 5.2 Delegate each stage's answer handling to the existing `GameEngine`; add a test proving stage
  answers are evaluated by the game engine and not by adventure logic.
- [x] 5.3 Feed stage outcomes into the existing idempotent progression pipeline, including stable session
  ids; add a replay test proving no double grant.
- [x] 5.4 Use `recommendLevel` for adventure stage level selection and `nextPlayableLevel` for the play
  route; add a test proving the two selectors diverge for an unmastered child.
- [x] 5.5 Add interruption handling: resume from persisted state or explicit restart, and never report an
  abandoned adventure complete.
- [x] 5b Runtime integration: wire the runner into the WORLD / DISCOVER entry points with an adventure
  picker, an `AdventureScreen` that mirrors the runner phases, a sessionless store that mints stage
  session ids from `(child, adventure, stage)` and persists snapshots to the local parent-scoped
  `adventure_runs` table, and one bundled authored adventure (The Wobbly Bridge, 3 stages) kept at pack
  version `0.5.0`. Stage outcomes flow through the same idempotent progression pipeline as `/play`, and
  completion grants rewards exactly once via the content-derived rewards resolution. Includes an
  end-to-end route test that begins, plays, and finishes the adventure, plus tests for restore-from-
  the-finale (a finale snapshot must resume so the child can finish, never bounce back to not-started).

Implementation notes for this stage:

- `src/adventure/runner.ts` is the whole engine: a pure `reduceAdventure` with no I/O, and no branch that
  reads a clock. Session ids are supplied on `start`/`advance` rather than minted, because
  `createGameSession` would otherwise call `Date.now()` and a module counter and break replay.
- The finale is reached only through `enter-finale`, and `complete-finale` additionally requires one
  completed summary per authored stage. An abandoned run has no route into the finale, so "abandoned is
  never reported complete" is structural rather than a check a caller must remember.
- Answers are delegated to `answerCurrentQuestion`, and stage results reach progression through
  `outcomeFromResult` -> `applySessionOutcome`, the same seam `/play` uses. The adventure adds no new
  grant path, so a replayed stage session id is already idempotent.
- Stage levels come from `recommendLevel` (the mastery frontier) only for stages that opt in with
  `useRecommendedLevel`; authored levels are used otherwise. Neither selector ever returns a `locked` or
  `gated` level, so an adventure cannot become a back door around the level gate.
- `src/adventure/persistence.ts` stores session progress but not questions — questions are content, so
  they are re-read from the pack on resume, keeping the session id and idempotency key intact.
  `restoreAdventure` returns `null` for a snapshot that no longer matches the authored content rather
  than silently cold-starting mid-adventure.
- The `adventures` collection is optional. The bundled pack gained exactly one authored adventure but stays
  at version `0.5.0`, and all 101 question ids, 60 levels, and existing game packs remain untouched.
- Adventure runs are pure runner snapshots: `restoreAdventure` always re-reads questions from the pack,
  so a run interrupted anywhere — including during the finale — resumes at the exact question it stopped
  at; a finale-phase snapshot restores the finale (never a cold restart) so the child can still finish.
- Completion grants rewards via `resolveAdventureRewards(pack, adventure)` — content-derived, not read back
  from storage — through the idempotent `applyAdventureCompletion` seam keyed on `completedAdventureIds`.

## 6. Deterministic learning engine

- [x] 6.1 Add optional Skill DNA to skills: subskills and misconception tags, validated and optional.
- [x] 6.2 Add `skillMastery` as a pure function with per-subskill fallback to whole-level outcomes and an
  explainable result; add a determinism test.
- [x] 6.3 Add `targetedReview` preferring content tagged for a demonstrated misconception; add a
  stability test and a no-tag-invention test.
- [x] 6.4 Add authored "why?" explanations surfaced after a correct answer, dismissible, readable from
  validated content with no runtime generation.
- [x] 6.5 Assert adaptation never selects a `locked` or `gated` level and never mutates access states.
- [x] 6.6 Extend the authoring import-graph test to assert no app file reaches the generation module or
  the Gemini endpoint.
- Skill DNA is authored, not derived: `SkillDna.subskills` / `misconceptionTags` and `LevelDefinition
  .subskill` / `QuestionDefinition.misconceptionTags` are optional, so every existing pack still validates.
  The pack validator is the fail-closed boundary — an unknown subskill or tag is rejected at publish
  rather than silently ignored, which is what makes "the engine can never invent a tag" true by
  construction instead of by convention.
- No per-question attempt history is persisted. `demonstratedMisconceptionTags` accumulates on
  `ProgressionState` from the wrong attempts of a completed session, so the set is bounded by the pack's
  whole canonical vocabulary, de-duplicated in first-seen order, and idempotent under a replayed session.
- `skillMastery` aggregates `plays` (sum) and a plays-weighted mean of `bestAccuracy`, then compares
  against pooled thresholds (`MASTERY_PLAYS` x level count, `MASTERY_ACCURACY`). A sub-skill with no
  levels of its own can never report mastered, and a whole skill is mastered only when every authored
  sub-skill is; `reasons[]` is the evidence a screen is allowed to show.
- `targetedReview` sorts accessible questions by targeted-tag match count, then level order, then
  traversal position, and fills the remainder deterministically. It reaches only `levelIsAccessible`
  levels, so review can never be a back door around the level gate — and because
  `previousLevelPlayed` still applies, an unlocked level past the free range stays unreachable until its
  predecessor has actually been played.
- The "why?" button appears only on a correct answer with an authored `explanation`, and holding it open
  pauses the result auto-advance so the explanation cannot be missed by the beat that would have moved on.
  Nothing is generated at runtime: the text is content, validated on the way in.


## 7. Creation, museum, and quests

- [x] 7.1 Add `src/creation/` with a child-scoped creation store: SQLite first, deterministic, defensive
  hydration that discards malformed records.
- [x] 7.2 Add Wonder Workshop creation flows that record kind, source pack and level, and the child's own
  input, with no network call.
- [x] 7.3 Add knowledge artifacts derived from persisted collected rewards, granted idempotently, and a
  Knowledge Museum that browses at scale with a bounded list.
- [x] 7.4 Add real-world quests with a pending state, parent-only confirmation as the sole path to
  crediting rewards, and child-safety validation of quest copy.
- [x] 7.5 Add optional family quests with parent initiation and child completion.
- [x] 7.6 Add the non-AI Teach Sprout prompt sequence; record only completion, never the child's words.
- [x] 7.7 Add tests for scoping, idempotency, defensive hydration, and the copy-safety boundary; parent
  gating (7.4) and the no-model boundary (7.6) tests land with their own items. (4.1–4.3, 4.5, 5.2,
  5.4, 5.5 inherited.)

### Group 7, slice A — creation + museum (committed)

- `src/creation/`: `types.ts` (story/picture/song, `CREATION_TITLE_MAX` 60, `CREATION_INPUT_MAX` 500,
  `creationIdFrom` derived id), `normalise.ts` (defensive hydration: malformed records discarded,
  child-owned text clamped), `store.ts` (zustand, child-scoped, `find-creation-store` newest-first),
  `persistence.ts` (local-only, no sync enqueue — a creation has no cloud home), `index.ts`.
- `src/museum/museum.ts`: artifacts derived purely from `collectedRewardIds` + pack rewards, pack order,
  always unique; `MUSEUM_PAGE_SIZE` 50 bounds the list view while `total`/`hasMore` keep scale visible.
- SQLite: migration v4 adds `creations` (parent+child+creation-id PK, `created_at DESC` index),
  `SCHEMA_VERSION = 4`, `createCreationsRepository` registered in `src/db/index.ts`.
- `src/db/bootstrap.ts`: hydrates the creation store after progression and adventure runs.
- UI: `app/workshop.tsx` (Wonder Workshop: pick kind, anchor to a played level, name + words, save
  offline), `app/museum.tsx` (bounded, summary-first list; detail only for the expanded row), ME tab
  gained "Made by you" and "Knowledge Museum" sections that link to the two routes.
- Tests: `src/creation/__tests__/{normalise,store,persistence}.test.ts`,
  `src/components/__tests__/WorkshopScreen.test.tsx` (progressed + save via `userEvent`),
  `src/museum/__tests__/museum.test.ts`. Suite count 117 → 122.

Slice B (7.4–7.6): quests (child + family), parent confirmation as the sole reward path, quest copy
child-safety validation, and the non-AI Teach Sprout sequence — next commit.

### Group 7, slice B — quests + Teach Sprout (committed)

- Quest "record" model: only `(parent_uid, child_id, quest_id)` per quest. A child tap moves a quest to
  `awaiting-confirmation` without touching rewards (7.4); a family quest starts `proposed` from the
  parent area, becomes `awaiting-confirmation` once the child marks it done, and only then can be
  confirmed (7.5). Confirmation is the single reward moment and is idempotent via
  `completedQuestIds`, so a replay can never double-grant (spec: parent confirmation is the sole path).
- `src/quest/`: `types.ts` (closed `child|family` scope + `proposed|awaiting-confirmation|completed`
  state vocab), `rules.ts` (mark/propose/confirm state machine), `normalise.ts` (defensive hydration),
  `persistence.ts` (local-only, no sync enqueue like creations), `store.ts` (child-scoped), `index.ts`.
- Progression gained `completedQuestIds` + `taughtPromptIds` (`emptyProgression`, `normaliseProgression`)
  and pure grants `applyQuestCompletion` / `applyTeachCompletion` (both idempotent). Forwarded as
  `recordQuestCompletion` / `recordTeachCompletion` actions on the progression store.
- Teach Sprout (7.6): `src/teachSprout/sequences.ts` fixes an authored 4-step count-together set —
  no model call, no text input, nothing leaves the device; `TeachScreen` records only `sequenceId`.
  The no-model boundary is enforced structurally by `scripts/__tests__/authoring.test.ts` (any Gemini
  /AI reference under `src/` or `app/` fails).
- Copy safety: `src/safety/contentSafety.ts` gained `reviewQuestCopy` (title + task, same scanned
  terms) and `reviewContentForChildSafety` now reviews `pack.quests`; `validate.ts` rejects unsafe or
  incomplete quests at authoring time (real-world quests reach a child, so words are checked like all
  child-facing text).
- SQLite: migration v5 adds `quest_records` (+ `SCHEMA_VERSION = 5`), `createQuestsRepository`
  registered; `src/db/bootstrap.ts` hydrates the quest store after creations.
- Bundled pack now authors three quests ("Read to a grown-up", "Count the groceries", family
  "Water a garden together") referencing existing rewards; `meta.version` bumped `0.6.0 → 0.6.1`.
- UI: `app/quests.tsx` + `QuestScreen` (child claims quests; proposed family quests are actionable the
  same way), `app/teach.tsx` + `TeachScreen` (step walkthrough, "I taught it!" on the last step),
  `ParentQuests` section wired into `app/parent.tsx` (confirm pending + propose family), ME tab gained
  "Quests" and "Teach a sprout back" sections.
- Tests: `src/quest/__tests__/{rules,normalise,store,persistence}.test.ts`,
  `src/progression/__tests__/{quests,teach}.test.ts`, `src/safety/__tests__/contentSafety.test.ts`
  (quest copy), `src/data/model/__tests__/validate.test.ts` (quest validation + a UI regression fix:
  proposed family quests originally rendered no "I did it!" button). Suite count 122 → 130.

## 8. Accessibility, performance, and visual polish

- [x] 8.1 Verify text scaling at the largest supported step with no clipping, ellipsis, or overlap on the
  world, discover, and ME surfaces; add rendering tests.
- [x] 8.2 Verify touch targets, contrast, and non-colour state signalling on the new surfaces.
- [x] 8.3 Verify reduced-motion behaviour for world and adventure transitions.
- [x] 8.4 Verify the world and museum lists meet the existing performance budgets with a large pack.
- [x] 8.5 Add the `sproutoria-ui-analysis.md` reference and confirm the art direction reads as a premium
  storybook world rather than a dashboard.

## 9. Validation and close-out

- [x] 9.1 `npm test` green, including the new suites.
- [x] 9.2 `npm run typecheck`, `npm run lint`, `npm run format:check` green.
- [x] 9.3 `npm run validate:env -- --env qa`, `npm run security:check`, `npx expo-doctor` green.
- [x] 9.4 `npm run openspec:validate` green, and the content pack validates through its real surface:
  the `content-model` and `seed-games` suites in `npm test` plus a
  `npm run content:levels -- --up-to 12 --dry-run` authoring pass. (There is no `content:validate`
  script; the pack is validated at the provider boundary and by the authoring CLIs.)
- [x] 9.5 Commit each stage locally on `qa`. Do not push, merge, or release.
- [x] 9.6 Record device visual QA as an open item: the connected device has no child profile, so the
  child-facing flows remain unverified on hardware.

## Open items carried forward

These predate this change and are not part of its scope, but remain open:

- `src/db/persistence.ts:sessionIdFromOutcome()` still derives a session id instead of using
  `outcome.sessionId`.
- Progression SQLite, blob, and outbox writes are not one transaction.
- Device visual QA: the connected device has no child profile, so the child-facing flows remain
  unverified on hardware (recorded in 9.6).

The carried-forward "Answer layout has no rendering test" is resolved: `src/game-ui/__tests__/AnswerButton.test.tsx`
covers short, long multi-line, and long-among-options rendering with full text and no truncation/overflow.
