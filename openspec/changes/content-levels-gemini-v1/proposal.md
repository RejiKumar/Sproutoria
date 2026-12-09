# Proposal: content-levels-gemini-v1

## Why

Five problems block the next product revision, all in the child-facing play loop and the content
pipeline that feeds it.

1. **No AI content authoring.** The bundled pack is 5 games / 25 levels / 101 questions, hand-written
   in `src/data/bundled/content-pack.json`. Scaling to 100 levels per category is impossible by hand,
   and Stage 14 already owns a validated, checksummed publish pipeline — it just has no authoring feed.
2. **Long answer text crashes gameplay.** `AnswerButton` renders its label with `numberOfLines={2}`
   inside a `width: '48%'` grid cell whose child is `flex: 1`. Long answer text is either clipped or
   overflows the row. The product explicitly forbids truncation, and the bug is global (every game
   kind renders through the same component).
3. **Only five levels exist and the count is implicit.** The model already supports
   game → many levels, but nothing states how many, nothing carries difficulty, and levels 6+ do not
   exist, so the "up to 100 levels" requirement has nothing to gate.
4. **The World menu truncates names and only one game says "Play Now".** `AdventurePath` renders
   labels with `numberOfLines={1}` in a 90px slot, so "Memory Garden" becomes "Memory Ga…". The
   "Play now" caption is emitted only for a single `currentGame` (always Monster Count for a new
   child), and node presses drop the level, so the child cannot tell which level an action starts.
5. **World and Progress show near-static rewards.** Points/stars are only written at session
   completion, the World bar labels XP as "Gems", the "Gifts" chip is `totalItems - placedItems`
   (a constant until a world item unlocks), no currency reward is ever surfaced, and
   `recordResult` has **no idempotency guard** — a re-render, navigation, restart, or sync retry can
   double `plays`, `totalXp`, and every total.

## What Changes

- **Gemini question generation as a CLI tool inside the existing Stage 14 pipeline**
  (`src/content/generation/`, `scripts/content/generate.ts`, `npm run content:generate`). Strict
  `responseSchema` structured output, per-question validation against the Stage 04 content rules,
  typed rejection reasons, and no publish on failure. `GEMINI_API_KEY` lives only in Node; nothing
  AI-shaped is imported by the app, and no child/profile data ever enters a request.
- **Answer buttons grow with their content.** `AnswerButton` and the gameplay `AnswerGrid` stop
  truncating, stop using percentage-width cells, and wrap long text with a 44dp+ touch target.
- **An explicit, arbitrary level model.** `LevelDefinition` gains optional `difficulty`; an authoring
  script extends any game to any level count (the bundled pack ships 12 per game so the gate is
  reachable); all UI derives levels from the pack.
- **Free levels 1–10, rewarded-unlock levels 11+.** A deterministic `levelAccess` rule over a
  `RewardProvider` seam (`RewardedAdProvider` dev/mock only, disabled in production, so production
  fails safe and never claims an ad was watched), with `rewardedUnlocks` stored per level in
  progression.
- **One progression source of truth with idempotent rewards.** A pure `worldResources()` module backs
  the World bar, the Progress hero, and the gated-level UI; a completed session is awarded once per
  stable `sessionId` (`completedSessionIds`), so re-render, navigation, restart, offline replay, and
  sync retry cannot duplicate points, stars, diamonds, or gifts.

## Non-Goals

- No new backend, database, or cloud service. Still the single Firebase project `wondersprout-759a5`.
- No AI call at runtime, no AI in the app bundle, no child data sent to any model.
- No real rewarded ad SDK, and no real Play Billing. Both stay behind documented seams.
- No rewriting of the GameEngine, the Stage 14 publish pipeline, or the World/Progress visual design.
- No redesign: the dark reference UI, rounded cards, characters, animations, and navigation stay.

## Impact

- New: `src/content/generation/*`, `scripts/content/generate.ts`, `scripts/content/extend-levels.ts`,
  `src/progression/levelGate.ts`, `src/progression/resources.ts`, `src/rewards/*`, plus tests.
- Modified: content model + validator, bundled pack (levels 6–12 per game, reward values), progression
  types/rules, progression store, `AnswerButton`, `GameScreen` grid, `AdventurePath`, World tab,
  Progress tab, play route, `package.json`, `.env.example`, `scripts/security-audit.mjs`, `README.md`.
- Risks: the bundled pack grows (25 → 60 levels); the progression JSON gains two fields, so
  hydration is normalised defensively for rows written by the previous shape.
