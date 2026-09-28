# Tasks: content-levels-gemini-v1

Status legend: `[x]` done and covered by a test, `[~]` implemented but incomplete, `[ ]` not started.

## 1. Content model: difficulty + level extension tooling

- [x] 1.1 `src/data/model/content.ts`: `difficulty?: number` on `LevelDefinition`; `value?: number` on
      `RewardDefinition`
- [x] 1.2 `src/data/model/validate.ts`: accepts a non-negative integer `difficulty` and a non-negative
      integer reward `value`, rejects everything else
- [x] 1.3 `src/data/model/extendLevels.ts` + `scripts/content/extend-levels.ts`: `content:levels
      --game <id> --up-to <n>`; appends levels by deterministically rotating that game's existing
      question ids; any positive count, no hardcoded maximum; `--dry-run` writes nothing
- [x] 1.4 `src/data/bundled/content-pack.json`: extended 25 → 60 levels (12 per game); every previously
      bundled question id preserved and still referenced
- [x] 1.5 `package.json`: `content:levels` script
- [x] 1.6 Tests: `src/data/model/__tests__/extendLevels.test.ts`, `src/data/__tests__/bundled.test.ts`

## 2. Gemini generation tooling (Node-only)

- [x] 2.1 `src/content/generation/types.ts`: `GenerationRequest`, `GenerationResult`,
      `RejectedQuestion` (with `reasons`), `GenerationFailureCode`, hard `MAX_QUESTIONS_PER_REQUEST`
- [x] 2.2 `src/content/generation/schema.ts`: `responseSchema` for `{ questions: Question[] }`,
      constrained to the existing `QuestionKind` values
- [x] 2.3 `src/content/generation/prompt.ts`: bounded system + user prompt; authoring parameters only
      (skill, game, age band, difficulty, level, kind, count); no child/profile/progress field exists
- [x] 2.4 `src/content/generation/validate.ts`: `validateGeneratedQuestion` / `validateGeneratedBatch`
      covering required fields, known kind, known game, level range, known age band, non-empty strings,
      prompt bounds, option count per kind, duplicate options, `correctAnswer` ∈ `options`, difficulty
      bounds, duplicate ids. Typed reasons; never throws; never repairs
- [x] 2.5 `src/content/generation/gemini.ts`: `generateContent` to
      `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`, `x-goog-api-key`
      header (never in the URL or body), `responseMimeType: 'application/json'`, default
      `gemini-2.5-flash-lite` overridable via `GEMINI_MODEL`; typed failures `invalid_api_key |
      rate_limited | api_error | empty_response | safety_blocked | network_error | invalid_json`; no
      automatic retry; the timeout is wired to the real `AbortSignal`
- [x] 2.6 `src/content/generation/index.ts`: `generateQuestions()` (build → call → parse → validate) and
      `toQuestionFragments()`; a partially-valid batch is never reported as a success
- [x] 2.7 `scripts/content/generate.ts`: `content:generate`; `GEMINI_API_KEY` read from the Node env
      only; local pack validation (game, level, kind, age band, count) runs *before* the key check so a
      bad argument never needs a secret; writes a fragment file only when the batch validates; exits
      non-zero listing every rejected question
- [x] 2.8 `.env.example`: `GEMINI_API_KEY=` and `GEMINI_MODEL=` placeholders only, never `EXPO_PUBLIC_`
- [x] 2.9 `scripts/security-audit.mjs`: fails on a committed populated `GEMINI_API_KEY`
- [x] 2.10 Tests: `src/content/generation/__tests__/{gemini,generation}.test.ts`,
      `scripts/__tests__/authoring.test.ts` (request body, every rejection reason, every typed API
      failure, no write on rejection, no generation import in the app graph, no AI key under
      `src/`/`app/`)
- [x] 2.10a `toQuestionFragments` translates the model's `correctAnswer` into the engine's option
      ordering (`pick-one` → correct option first), because `evaluateAnswer` reads the answer from
      `options` and display shuffles options anyway
- [x] 2.11 README: document `content:generate`, the key, the model override, and the guarantee that
      generation is offline and never runs in the app

## 3. Level access rule (free 1–10, rewarded 11+)

- [x] 3.1 `src/progression/levelGate.ts`: `FREE_LEVEL_LIMIT = 10` named constant;
      `levelAccess(pack, state, level)` → `free | unlocked | gated | locked`; free levels follow normal
      progression; levels beyond the limit need that specific level id in `rewardedUnlocks`
- [x] 3.1a `recommendedLevel()` returns the next level the child can *play* (first accessible unplayed),
      then the first level they cannot play (the reward target), then the last level; `needsReward`
      carries the caption decision so the UI does not re-derive it
- [x] 3.1b `nextPlayableLevel()` is the play-route fallback: never returns a locked or gated level and
      never sends a child who finished the free range back to level 1
- [~] 3.2 `src/progression/types.ts`: `rewardedUnlocks: string[]` on `ProgressionState` is done and
      hydrated; the `unlockReward()` mutation that the reward provider will call is **not implemented**
      yet — nothing in the UI calls the provider yet
- [x] 3.3 `src/progression/index.ts`: exports the gate helpers
- [x] 3.4 Tests: `src/progression/__tests__/levelGate.test.ts` (level 1 free, sequential free range,
      level 11 gated, one unlock opens only that level, a gated level still needs its predecessor,
      replay is a no-op, the free limit is the named constant, arbitrary level counts)

## 4. Reward provider seam

- [x] 4.1 `src/rewards/provider.ts`: `RewardProvider { id, available, label, requestUnlock(request) }`
- [x] 4.2 `DisabledRewardProvider` (`available: false`, `unavailable` result) — lives in `provider.ts`
      rather than a separate `disabled.ts`, because the interface and its only always-safe
      implementation belong together
- [x] 4.3 `src/rewards/mockRewardedAd.ts`: development/test provider, labelled "test reward (dev only)"
      and never as a real advertisement
- [x] 4.4 `src/rewards/index.ts`: `createRewardProvider()` resolves disabled unless
      `EXPO_PUBLIC_REWARDED_ADS_ENABLED === 'true'` **and** `appEnv !== 'prod'` (prod fails safe
      regardless of the flag)
- [x] 4.5 Tests: `src/rewards/__tests__/rewards.test.ts` (prod always disabled for every flag value, QA
      requires the exact opt-in, mock is dev-labelled, no billing import)

## 5. Progression rewards: idempotent + correct values

- [~] 5.1 The play session's stable `sessionId` is carried into `SessionResult` → `SessionOutcome` →
      `PrSession` → `completedSessionIds` and the store skips a duplicate before persisting.
      **Still open:** `src/db/persistence.ts:sessionIdFromOutcome()` derives its own id from child/game/
      level/time/score instead of using `outcome.sessionId`, so the outbox row and the idempotency key
      can disagree across a sync retry
- [x] 5.2 `src/progression/rules.ts`: `completedSessionIds` bounded to the last 50
      (`MAX_PROCESSED_SESSIONS`); `applySessionOutcome` returns the identical state when the session was
      already processed
- [x] 5.3 `src/data/model/content.ts` / `validate.ts`: optional reward `value` (default 1) so diamond and
      gift totals come from content
- [x] 5.4 `src/progression/resources.ts`: pure `worldResources(pack, state, worldId, placedItemIds)` →
      stars, points, diamonds, gifts, spentGifts, using the existing star bands and the existing XP
      formula. (`pendingGifts` was dropped: it was a duplicate of `gifts` and nothing read it.)
- [~] 5.5 `src/state/progressionStore.ts`: one computation produces the next state, the SQLite blob, the
      session row, and the sync outbox, and a duplicate outcome is a no-op before any write.
      **Still open:** the writes are still fire-and-forget rather than one transaction, so a failure
      between the blob and the outbox can still diverge
- [x] 5.6 `src/db/repositories/progressionRepository.ts`: hydrates rows lacking `rewardedUnlocks` /
      `completedSessionIds` via `normaliseProgression` without losing totals
- [x] 5.7 Tests: duplicate session is a no-op; pre-existing rows hydrate; star bands and the XP formula
      are unchanged; currency rewards add diamonds; collectible rewards add gifts; placed world items
      consume gifts without going negative

## 6. Answer button / grid layout fix

- [x] 6.1 `src/game-ui/AnswerButton.tsx`: no `numberOfLines`; label `flex: 1` + `minWidth: 0` +
      `flexShrink: 1`; tile grows to content with a `minHeight: 68` touch target
- [x] 6.2 `src/components/GameScreen.tsx`: `flexBasis: '47%'` + `minWidth: 0` + `flexShrink: 1` instead
      of `width: '48%'` + `flexGrow`; no fixed line limits
- [ ] 6.3 Tests: short option, long multi-line option, and a long option among several options all
      render full text with no truncation and no container overflow (needs rendering assertions)
- [ ] 6.4 Manual check: a long answer in every game kind on a small screen

## 7. World menu: readable names, per-game current level, consistent actions

- [x] 7.1 `src/game-ui/AdventurePath.tsx`: no `numberOfLines` on the game name or caption; label slot
      widened
- [x] 7.2 `app/(tabs)/world.tsx`: per-game recommended level and access state via `levelAccess`
- [~] 7.3 per-game primary action: "Play now" is derived per game, not a single-game special case, and
      the caption/state come from `needsReward`. **Still open:** the node press always routes to play;
      the gated case still needs to call `RewardProvider.requestUnlock()` and persist the unlock
- [~] 7.4 `app/(tabs)/world.tsx` uses `worldResources()` and `ResourceBar` shows points/diamonds/gifts.
      **Still open:** `app/(tabs)/progress.tsx` still keeps its own resource read and was not migrated
- [x] 7.5 `app/play/[gameId].tsx`: honours a requested level and falls back to `nextPlayableLevel()`, so
      a stale or unlocked-by-reward request cannot start a locked level
- [ ] 7.6 Tests: `src/app-tests/__tests__/world-tab.test.tsx` (every accessible game shows a play
      action, a gated level shows the unlock action, a locked level shows a locked state, the advertised
      level is the one that starts, resource values come from `worldResources()`)

## 8. Validation and manual verification

- [x] 8.1 `npm test` — 100 suites, 681 tests, all green
- [x] 8.2 `npm run typecheck`, `npm run lint` (0 errors, 0 warnings), `npm run format:check`
- [x] 8.3 `npm run validate:env -- --env qa` and `npm run security:check`
- [x] 8.4 `npx expo-doctor` (21/21) and `npm run openspec:validate` (22 passed, 0 failed)
- [ ] 8.5 Manual Android verification: blocked — the OnePlus device has no child profile and needs
      parent Firebase sign-in, and no emulator is currently running
- [x] 8.6 Update `README.md` (level structure, free vs gated levels, reward values, content commands,
      `content:generate`)
- [x] 8.7 Committed locally on `qa`; never pushed

## 9. Bugs found and fixed while writing the tests

These were real defects, not test-expectation mismatches:

- `recommendedLevel()` returned the first *blocked* level, so a new child was sent to level 2 and a
  child who had finished level 3 was pointed at level 5.
- The play route fell back to `firstAccessibleLevel()`, sending a child who had finished level 5 back
  to level 1; it also fell back to `firstLevel()`, which could bypass the gate.
- `world.tsx` counted gated nodes by matching an English caption string.
- `callGemini` created an `AbortController` and aborted it on a timer, but never passed the `signal` to
  `fetch`, so the timeout could not fire.
- `toQuestionFragments` validated the model's `correctAnswer` and then discarded it. The engine reads
  the answer from `options` (`pick-one` → `options[0]`), so generated questions would have been
  published with the wrong answer marked correct.
- `content:generate` required `GEMINI_API_KEY` before validating local pack arguments, so a bad game id
  could not be diagnosed without a secret.
- `src/progression/resources.ts` had a corrupted dash sequence in its doc comment and exported
  `pendingGifts`, a duplicate of `gifts` that nothing read.
- `MockRewardedAdProvider` used the `_request` unused-argument convention for a parameter it did use.
