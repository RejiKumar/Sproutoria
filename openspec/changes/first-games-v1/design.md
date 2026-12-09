## Context

Stage 06 proved the generic engine: any valid `GameDefinition` in the validated content pack plays
through `app/play/[gameId].tsx` + `GameScreen.tsx` with session lifecycle, rules, scoring, timing,
and rewards — but the bundled pack still carries zero games (`version 0.0.0`, placeholder). Stage 07
is the first content-authoring stage: seed the five games the roadmap names, entirely as data, and
handle the one real UX gap the Stage 06 question contract creates (correct answer pinned first).

## Goals / Non-Goals

**Goals:**
- Author five playable games as content in the bundled pack, one per `GameKind`, using only the
  engine-supported `QuestionKind`s; no per-game code, no new screens.
- Every authored level is completable by a child who picks correctly; `options[0]` stays the correct
  answer in the data (engine contract) while a display helper decouples *visual* order.
- Rewards exercised across all three `RewardKind`s so the reward-resolution path is proven on real
  content.
- The seeded pack passes `validateContentPack`; the seed-games test suite play-tests each game
  start→complete through the engine.
- Zero new dependencies, assets, env vars, or backend involvement; Play/World tabs unchanged.

**Non-Goals:**
- No world-building/game-selection UI (Stage 08), no progression persistence (Stage 09), no AI/NL
  answer checking, no asset bundles, no per-kind rich renderers.
- No engine rule changes: `evaluateAnswer` still uses content-model `options` verbatim; only the
  screen's *presentation* order changes.

## Decisions

### 1. Content shape: 5 games × 2 levels × 3 questions, all kinds exercised
- Games reference their roadmap skills (`monster-count`→numeracy, `pattern-builder`→logic+
  creativity, `memory-garden`→logic, `word-adventure`→reading, `science-lab`→science).
- Levels order at least three questions each (small but playable, 3–5 per level); rewards declared
  on every level.
- Question kinds per game chosen to match the game's skill and stay coercion-friendly for the
  generic renderer: pick-one everywhere it needs single-choice; pick-many for multi-select; one
  `match` level in Memory Garden (pairs `left=right`); one `sequence` level in Pattern Builder
  (ordered options); one `open` question in Word Adventure (typed word, manual/uncorrected).
- Options data carries the correct answer at `index 0` for pick-one (rule contract); pick-many
  options are the full correct set; sequence options are the canonical order; match options are the
  canonical `left=right` pairs.
- Rationale: exercises the whole rules surface (rules.ts switch + all utils) on real content and
  keeps authored questions validatable by the existing validator.

### 2. Deterministic display ordering in `src/game/display.ts`
Environment: children tap options as rendered; pick-one's contract means the correct answer is
`options[0]`, so naive rendering pins the right answer to the top-left slot — a giveaway.
Decision: add a pure `displayOptions(question, index)` helper. For pick-one / pick-many / match /
sequence it returns a deterministic permutation of the same option strings seeded by the question id
(+ a rerender counter to break between tries); for open and for sub-2-option sets it returns the
options unchanged. `GameScreen` uses the returned array only for layout; `evaluateAnswer` still
receives the child's chosen strings and reads them against the content-model `options`.
- Seed derivation: a tiny string hash of `question.id` (stable across sessions/runs) combined with
  `index` so repeat plays reshuffle; LCG + Fisher–Yates for portability (no `Math.random`, no
  crypto, no new deps).
- Determinism tests assert: same question+index → same order; different index → different order
  (for a question with enough options); the returned set is exactly the option set (no additions/
  removals); sub-2-option sets are unchanged.
- Rationale: keeps the engine rule contract intact (data still correct-first), no per-game logic,
  fully unit-testable, and fixes the tell without touching rules/session/scoring.

### 3. Pack metadata bump and snapshot ownership
The bundled pack version moves to `0.1.0` with `packName: wondersprout-seed-v1`; all other
meta fields unchanged. `bundled.test.ts` assertions are updated to match. Any future stage that
edits the pack bumps `version` again.
- Rationale: version is the snapshot identity the provider reports (`provider.version`); keeping it
  accurate is required by the "update documentation/examples when configuration changes" rule.

### 4. Seed-games test suite plays through the real engine
A `src/game/__tests__/seed-games.test.ts` loads `BundledContentProvider`, validates the pack, and
for each of the five games: looks up the first level, builds the session with
`createGameSession`, answers every question with the correct answer (first option / full set /
canonical order / first pair set / any text for open), and asserts the session completes with
`state === 'complete'`, all questions answered, score reflecting full correctness, and the level's
`rewardIds` resolved. A companion test answers incorrectly in one question and asserts score
reduction + non-full accuracy, proving scoring on real content (not just fixtures).
- Rationale: this is the strongest acceptance proof for "five games work through the common engine"
  and doubles as regression protection when later stages edit content.

## Risks / Trade-offs

- **`open` questions are manually flagged correct on any text** → intended/engine behavior;
  Word Adventure includes exactly one typed-word question and the suite treats any non-empty text
  as accepted. Real NL checking arrives (optional, gated) in a later stage.
- **Pick-many correctness requires selecting the full set** → authored prompts say "Pick all of…"
  so the child's goal is clear; the full-options-are-correct convention is the Stage 06 contract.
- **Match requires selecting all canonical pairs** → same "pick all pairs" framing; the engine
  contract is unchanged.
- **Seed content is small (5 games, 3–5 questions per level)** → intentionally minimal and
  playable; real content breadth and live firestore sourcing are the content-management stages.
- **Display shuffle may reorder on replay** → harmless (rule read is order-independent), intended.

## Migration Plan

Additive single-stage change on `qa`: content-pack.json (additive entities + version bump), new
`src/game/display.ts`, small `GameScreen.tsx` layout change, test updates/ADD. No model or provider
interface changes. Rollback = revert the commit; pack returns to placeholder and screens to their
Stage 06 behavior.

## Open Questions

- None.