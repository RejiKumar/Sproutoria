## Context

WonderSprout is offline-first: gameplay reads a validated `ContentPack` through the `src/data`
facade, and the Stage 14 pipeline publishes one aggregate document to Firestore `content/pack-en` that
is cached in SQLite and installed into `src/content/store.ts`. Content authoring is the missing
upstream half. The product asks for Gemini generation, an explicit multi-level model with a free/gated
split, and correct reward values — while forbidding any new backend, any AI call during gameplay, and
any child data reaching a model.

The existing seams this change plugs into rather than replaces:

- `src/data/model/validate.ts` — the single content validator (schema version, unique ids, reference
  integrity). Generated questions must satisfy it, so the AI path reuses it verbatim.
- `scripts/content/publish.ts` — the Stage 14 publish CLI (`content:publish`), the only supported way
  content reaches devices. Generation writes a pack/fragment that this CLI then publishes.
- `src/billing/provider.ts` — the inert-by-default provider pattern (`available: false`, `unavailable`
  result, feature flag, credentials-gated real provider) that the reward seam must mirror exactly.
- `src/progression/*` + `src/state/progressionStore.ts` + `src/db/persistence.ts` — the persisted
  progression pipeline (SQLite blob + session row + idempotent outbox writes) that must stay the one
  source of truth for World and Progress.

## Goals / Non-Goals

**Goals:**

- Gemini generation as an offline authoring CLI whose output is only usable after local validation.
- Zero AI coupling at runtime: no import from `src/content/generation/**` anywhere under `app/` or
  `src/` runtime paths, and no API key reachable from the React Native bundle.
- An arbitrary level count per game, with a deterministic free (1–10) / rewarded-gated (11+) rule.
- Rewards that move, persist, and cannot be double-counted, read by both World and Progress from one
  pure function.
- Layout fixes that stop deleting content and stop crashing, in the shared component only.

**Non-Goals:**

- No new backend/database/cloud service; no second Firebase project.
- No real ad SDK, no real billing, no production monetization behavior.
- No GameEngine rewrite, no new game kinds, no incompatible question types.
- No visual redesign; `design/references/` remains the golden reference.

## Decisions

### 1. Generation is a Node-only module tree under `src/content/generation/`
`src/content/generation/{types,prompt,schema,validate,gemini,index}.ts` is imported **only** by
`scripts/content/generate.ts`. It lives under `src/` so it can import the Stage 04 model by relative
path and share `validateGeneratedQuestion` with unit tests, but nothing under `app/` imports it, so the
Metro bundle never contains it. The key is read from `process.env.GEMINI_API_KEY` inside the script
layer only; there is no `EXPO_PUBLIC_` prefix, so Expo's inlining cannot reach it.
- Rationale: the product forbids an API key in the app and a runtime AI dependency. A separate import
  graph is the only enforcement that survives refactors; a test asserts the app graph stays clean.

### 2. One call, one `responseSchema`, `responseMimeType: application/json`
`generateContent` on `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`
with header `x-goog-api-key`. The request carries `generationConfig.responseSchema` describing
`{ questions: Question[] }` and `responseMimeType: 'application/json'`, so the model returns the shape
directly. Default model `gemini-2.5-flash-lite` (lightweight, cheap, structured-output capable),
overridable with `GEMINI_MODEL` so the fleet can be moved without a code change.
- Rationale: the official structured-output path is a schema plus a JSON mime type; using both is what
  makes the payload parseable without scraping. Keeping the model configurable avoids pinning a
  deprecated name.

### 3. AI output is a draft until local validation passes
The response is parsed, then every question is checked by `validateGeneratedQuestion` against the
Stage 04 rules plus authoring rules the model cannot be trusted for: known `kind`, known game, level
within 1..packMax, prompt length bounds, no empty strings, option count per kind, no duplicate options,
`correctAnswer` present in `options`, and no duplicate ids. A failure yields
`{ ok: false, rejected: [{ id, reasons }] }` and the CLI exits non-zero writing **no** pack. Validation
never throws and never silently repairs.
- Rationale: the product requires rejection with a reason and forbids publishing malformed AI output.
  Reusing the app's own validator keeps generated content legal for the engine by construction.

### 4. Generated questions are pack fragments, published by the existing CLI
`toQuestionFragments()` returns `QuestionDefinition[]` (plus optional `LevelDefinition` wiring) that
`content:generate` writes to a JSON file; `npm run content:publish -- --pack <file>` is still the only
way to ship them. Generation never writes the bundled pack or talks to Firestore.
- Rationale: keeps one content system, one checksum, one publish path — exactly the Stage 14 contract.

### 5. Levels are unlimited by construction; difficulty is optional data
`LevelDefinition` gains `difficulty?: number`. Nothing encodes "100": `scripts/content/extend-levels.ts`
(`content:levels --game <id> --up-to <n>`) appends levels by deterministically rotating that game's
existing question ids, so any count is reachable without touching code. The bundled pack ships **12**
levels per game (60 total) — enough for levels 11/12 to be genuinely gated and verifiable — reusing the
already-authored questions rather than inventing new ones.
- Rationale: the existing 101 questions stay valid and referenced; the gate becomes reachable; 100 is
  a flag, not an architecture change.

### 6. Free 1–10, rewarded-gated 11+, decided by one pure rule
`src/progression/levelGate.ts`: `FREE_LEVEL_LIMIT = 10` (named constant, no 100 anywhere) and
`levelAccess(pack, state, level)` → `free | unlocked | gated | locked`:
1. `order <= 10` → normal progression (first level, else previous level played).
2. `order > 10` → `gated` until that **specific** level id is in `rewardedUnlocks`, then normal
   progression applies on top.
Each gated level needs its own unlock; a single rewarded view never opens future levels.
- Rationale: deterministic, testable, and it composes with the existing previous-level rule instead of
replacing it.

### 7. `RewardProvider` mirrors `BillingProvider`: inert in production, mock in dev
`src/rewards/provider.ts` defines `RewardProvider { id, available, label, requestUnlock(request) }`.
`createRewardProvider()` returns `DisabledRewardProvider` (`available: false`, `unavailable` result)
whenever `EXPO_PUBLIC_REWARDED_ADS_ENABLED !== 'true'` **or** `appEnv === 'prod'`; otherwise the
development `MockRewardedAdProvider` (a clearly labelled, timer-backed test path). Production therefore
fails safe and can never record an unlock that implies a real ad. The child never pays: the seam only
grants a level unlock, and purchases stay parent-only in `src/billing`.
- Rationale: the PO forbids pretending an ad was watched; the existing billing seam is the precedent
  for feature-flagged, credentials-gated, prod-disabled providers.

### 8. One atomic, idempotent award per completed session
`SessionOutcome` gains `sessionId`. `applySessionOutcome` refuses to re-award when `sessionId` is
already in `completedSessionIds` (bounded to the last 50), so points, stars, diamonds, gifts, collected
rewards, achievements, and bests move exactly once. Rewards are written by the existing
`persistProgressAfterOutcome` path (SQLite blob + session row keyed by `sessionIdFromOutcome` +
outbox), so offline replay and sync retry are already safe; the in-memory guard closes the duplicate
mutation hole. Correct-answer points are shown live from the session score, and the completion award
equals the documented formula minus nothing — it is the only write, so there is no double count.
- Rationale: idempotency keyed on a stable session id is the mechanism the codebase already documents
  (`sessionIdFromOutcome`), extended to the progression state itself.

### 9. A single pure resource function backs World and Progress
`src/progression/resources.ts` → `worldResources(pack, state, worldId)` returns
`{ stars, points, diamonds, gifts, pendingGifts }`: stars from `totalStars` (existing band rule), points
from `totalXp` (existing formula), diamonds from collected rewards whose content `kind` is `currency`,
and gifts from collected `collectible` rewards that no placed world item consumes. Rewards gain optional
`value` (default 1) so these counts come from content, not from invented constants. The World bar
labelling is corrected (XP is points, not gems) and both screens call this one function.
- Rationale: kills the two static/local counters, makes every chip react to a completed level, and keeps
  values content-driven.

### 10. Answer buttons size to content; the grid cannot overflow
`AnswerButton` drops `numberOfLines`, gives the label `flex: 1` + `minWidth: 0` + `flexShrink: 1`, keeps a
`minHeight: 68` touch target, and lets the tile grow vertically. `AnswerGrid` replaces
`width: '48%' + flexGrow` cells with `flexBasis: '47%'` + `minWidth: 0` + `flexShrink: 1`, so a long
label wraps inside its cell instead of pushing the row wider than the screen.
- Rationale: the crash is the percentage-width cell plus an unshrinkable row; both are fixed in the
  shared component so all five game kinds benefit.

### 11. World menu: readable names, one consistent primary action
`AdventurePath` widens its label slot and allows two lines (no `numberOfLines={1}` on the game name).
The World tab derives, per game, the recommended level, its access state, and a primary action
(`Play now` for free/unlocked, `Watch ad to unlock` for gated, `Locked` otherwise), and presses push
`/play/<gameId>?level=<order>` so the action starts the level it advertises. "Play Now" stops being a
Monster Count special case and is defined as "the primary action for the current unlocked level".
- Rationale: the ambiguity the PO reported is a data problem (one `currentGame` driving the caption),
  fixed by deriving the action per game from progression.

## Files

- New: `src/content/generation/*` (+ `__tests__`), `scripts/content/generate.ts`,
  `scripts/content/extend-levels.ts`, `src/progression/levelGate.ts`, `src/progression/resources.ts`,
  `src/rewards/*` (+ `__tests__`), `src/app-tests/__tests__/world-tab.test.tsx`.
- Modified: `src/data/model/content.ts`, `src/data/model/validate.ts`,
  `src/data/bundled/content-pack.json`, `src/progression/{types,rules,unlocks,index}.ts`,
  `src/state/progressionStore.ts`, `src/game/{session,scoring,types}.ts`, `src/game-ui/AnswerButton.tsx`,
  `src/game-ui/AdventurePath.tsx`, `src/components/GameScreen.tsx`, `app/(tabs)/world.tsx`,
  `app/(tabs)/progress.tsx`, `app/(tabs)/play.tsx`, `app/play/[gameId].tsx`, `src/world/world.ts`,
  `package.json`, `.env.example`, `scripts/security-audit.mjs`, `README.md`.
- Untouched: `src/content/publish.ts`, `scripts/content/publish.ts`, `src/content/gateway.ts`,
  `src/content/refresh.ts`, `src/billing/*`, `src/db/migrations.ts`, the sync outbox/coordinator,
  `src/data/providers/*`, `src/design-system/*`, the GameEngine rules/evaluation.
