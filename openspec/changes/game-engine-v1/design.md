## Context

Stages 01–05 built the shell, design system, and the typed content boundary: `@/data` serves a
validated `ContentPack` (games as `GameDefinition` with kinds, levels, questions, rewards) through
`useContentPack()`, fully offline. There is currently no gameplay path — the Play tab is a static
empty state and the World tab only counts skills/games. Stage 06 needs a reusable, data-driven
engine so authored games render and play through one generic screen, satisfying "a generic game
definition renders without a dedicated screen." See proposal.md for motivation; the `game-engine`
delta spec defines the behavior.

## Goals / Non-Goals

**Goals:**
- A `src/game/` runtime core (session lifecycle, rules evaluation, scoring, timing, reward
  resolution) that is purely functional where possible and free of React/UI concerns, so it is
  unit-testable without the native renderer.
- A single generic play screen + dynamic route that consumes any valid `GameDefinition` from the
  content pack — no per-game-kind screens, no embedded per-question logic in the UI.
- Rule evaluation for the question kinds already defined in the content model (`pick-one`,
  `pick-many`, `sequence`, `match`, `open`) using declared `options`; scoring, timing, and reward
  results are computed in-memory and delivered to the screen, never persisted.
- Validation remains the gate: the engine only starts sessions for packs that pass
  `validateContentPack`; missing/unvalidated games yield the same loading/empty/error/retry states
  each tab already uses.
- Zero new dependencies; Zustand used only to hold the in-memory active session slice.

**Non-Goals:**
- No authored first-game content or real level content (Stage 07), no world-building/game-selection
  UI (Stage 08), no progression/reward persistence (Stage 09).
- No Firestore reads/writes, no network, no AI calls, no new assets or fonts.
- No per-game-kind screen components; game *kinds* from the content model are treated as data keys
  that later stages (07) can map to richer renderers without touching this engine.

## Decisions

### 1. Engine core in `src/game/` as pure modules
- `src/game/types.ts` — runtime types: `PlaySessionState` (`idle | active | complete`),
  `QuestionPresentation`, `AnswerEvaluation`, `SessionResult` (`score`, `accuracy`,
  `resolvedRewards`), `GameRuleResult`, `TimingSnapshot`, and constants like `DEFAULT_QUESTION_SECONDS`.
- `src/game/rules.ts` — `evaluateAnswer(kind, opts, answer)` returning `{ correct: boolean }` for
  each question kind: `pick-one`/`pick-many` compare against options; `sequence` checks order;
  `match` checks pairs; `open` is correctness-by-declaration (unscored as correct only if matched by
  the caller-provided expected — for now every submitted open answer is accepted and marked
  `manual`, so the engine works but real NL checking is out of scope).
- `src/game/session.ts` — a small pure reducer: `createGameSession(game, level, questions)`, and
  reductions `answerQuestion` / `advance` producing the next state and an optional `SessionResult`
  when the level completes. No timers inside the reducer — timing is a separate pure concern.
- `src/game/scoring.ts` — `computeScore(result)` from correctness and optional timing modifier
  (correct answers + accuracy; overtime answers still count, flagged `overtime: true`).
- `src/game/timing.ts` — `createTimer(startedAt, limitSeconds)` returning elapsed/remaining and an
  `isOvertime` flag; the screen polls `now` rather than the engine holding a timer.
- `src/game/rewards.ts` — `resolveRewards(level, pack)` returning `RewardDefinition[]` in pack
  order (collectible/badge/currency), using the content model's reward rows; an empty declared set
  yields an empty array.
- Rationale: pure, dependency-free modules make the whole engine testable under Jest with zero
  reanimated/skia mocking and keep the runtime trivially portable to the later native–heavy stages.
- Alternative: engine as a Zustand-only store with side effects (rejected: rules/scoring/timing
  deserve unit tests independent of store wiring; a reducer keeps state transitions explicit).

### 2. Session state via one Zustand slice, not Firestore
A `src/state/playSessionStore.ts` holds `{ session: PlaySession | null }` with `startSession(...)`,
`submitAnswer(...)`, and `endSession()`; all transitions delegate to the pure `session.ts` reducer.
The store is never persisted (`persist` middleware off) and replaced on each navigation; the Play
tab's generic screen reads the slice and drives the UI.
- Rationale: keeps the engine UI-lite, gives the route a single place to read/write the active
  session, and deliberately avoids shared/global child-progress persistence (Stage 09 owns that).
- Alternative: session state inside the screen component via `useState` (rejected: bloats the one
  generic screen and makes the route/screen contract harder to test).

### 3. Dynamic route `app/play/[gameId].tsx` renders a single generic `GameScreen`
- `src/components/GameScreen.tsx` (presentational, uses the design system): loading/empty/error/
  retry states identical in behavior to `state-views.tsx`, then the current question presentation,
  answer options (from `QuestionDefinition.options`), verdict, and a complete state summarizing the
  `SessionResult` (score/accuracy). It has no knowledge of game kinds.
- The route hydrates: `useContentPack` → look up the `GameDefinition` by param; empty state if the
  id is absent; error + retry if the pack failed; otherwise start (or resume) a session for the
  game's first level with its ordered `QuestionDefinition`s and render `GameScreen`.
- Play tab and World tab link to `app/play/[gameId]` only when a game exists; with games empty this
  stage both tabs keep their existing strings exactly (no behavioral regression).
- Rationale: the acceptance criterion is specifically "a generic game definition renders without a
  dedicated screen"; one route + one presentational screen is the minimum that proves it.
- Alternative: per-kind screens now (rejected — that is Stage 07 first-games scope and is the
  "hardcoded screen per game" the roadmap forbids).

### 4. Validation gates session creation
The route checks `useContentPack().data`; if the pack load failed or the pack fails
`validateContentPack`, the screen shows the error/retry state; the engine's
`createGameSession` asserts its inputs already passed validation (defensive `never`-style checks,
no throw-on-valid contract). A `pick-one` with <2 options is impossible here because
`validateContentPack` already rejects the pack containing it.
- Rationale: the engine's silent contract — only validate packs can be played — keeps gameplay
  logic free of re-validating references on every question, matching spec scenario "Malformed pack
  cannot reach the engine".

### 5. Timing stays non-total and screen-driven
`timing.ts` computes elapsed/remaining from wall-clock; when a question exceeds its limit it is
flagged `overtime` but `evaluateAnswer` still accepts the answer and the session advances normally
(spec "Overtime is flagged non-totally"). The screen polls with a single interval and stops on
session end; no background timers survive navigation (transition cleanup keeps tests deterministic).
- Rationale: matches the roadmap's "gameplay primarily on-device" and keeps the engine free of
  timer side effects that would leak in tests (the existing "worker failed to exit" jest noise
  argues against interval-heavy modules).
- Alternative: engine-owned `setInterval` (rejected: leak-prone, harder to unit test).

## Risks / Trade-offs

- **Generic screen is functionally sparse for now** → intended: this stage proves the data-driven
  flow end-to-end; rich per-kind renderers and real content are the next stages and consume the
  same `QuestionPresentation`.
- **`open` questions can't be auto-scored** → `evaluateAnswer` marks them correct on any submitted
  text (no AI/NL), which Stage 07 content can avoid; real AI is optional-gated later, never
  mandatory for ordinary gameplay.
- **Session store is non-persistent** → deliberate; losing a session on background/restart is
  acceptable this stage (Stage 09 adds persistence) and avoids building unprompted file storage.
- **Wiring new route into tabs without games** → guarded by gameCount checks so no dead link
  surfaces to a child before Stage 08's selection UI exists.

## Migration Plan

Additive single-stage change on `qa`: new `src/game/` modules, `src/state/playSessionStore.ts`,
`src/components/GameScreen.tsx`, `app/play/[gameId].tsx`, and tab navigation additions. No changes
to the content model, providers, bundled pack, or env. Rollback = revert the commit; Play/World
tabs return to their Stage 05 strings.

## Open Questions

- None. (Which exact first-game is playable is Stage 07; the engine keys off the content-model
  kinds and will not change.)