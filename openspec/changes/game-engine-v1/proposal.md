# Proposal: game-engine-v1

## Why

Stage 05 delivered the typed content model and validation, but gameplay still has no way to
render or run a game — every future game would otherwise need its own bespoke screen and runtime
logic. This stage builds a small, reusable, data-driven game engine so a generic `GameDefinition`
(from the content pack) renders and plays without a dedicated, hardcoded screen per game, while
keeping rules, scoring, timing, and rewards declarative and validated.

## What Changes

- Introduce a `src/game/` module with the engine core:
  - `types.ts` — runtime types for sessions, attempts, scoring, timing, and rewards.
  - `session.ts` — session lifecycle (start, answer, complete) driven by a `GameDefinition`/`LevelDefinition` from the content model.
  - `rules.ts` — level/kind-agnostic rule evaluation (pick-one options checking, sequence validation).
  - `scoring.ts` — base scoring rules (per-question score, accuracy, bonus for streak/timing guardrails).
  - `timing.ts` — per-question timing with elapsed + remaining + overtime handling.
  - `rewards.ts` — reward resolution for collectible/badge/currency kinds from the content model.
- Add a generic `GameScreen` renderer in `src/components/` (or under `app/`) that renders any
  game from its `GameDefinition` + `LevelDefinition` + questions — no per-game screens this stage.
  The screen stays data-driven and stub-simple: it proves the acceptance criterion ("a generic
  game definition renders without a dedicated screen") without building the real game engine
  (Stage 07's first-games scope).
- Runtime session state is plain in-memory + Zustand store scoped to the active play session
  (no Firestore, no persistence across app restarts — that is Stage 09 progression scope).
- Route: one generic dynamic play route (e.g. `app/play/[gameId].tsx`) that builds a session from
  the content pack and renders the generic screen; parent-gated if accessed, consistent with Stage 02.
- Validation of engine inputs traverses the `validateContentPack` output so a malformed pack can
  never reach the engine.
- Automated Jest tests for session lifecycle, rules, scoring, timing, reward resolution, and the
  generic screen render.

## Capabilities

### New Capabilities
- `game-engine` — reusable, data-driven gameplay core (session lifecycle, rules, scoring, timing,
  rewards) plus a generic renderer that plays any `GameDefinition` from the content model without
  a dedicated screen.

### Modified Capabilities
- (none — no existing specs change behavior)

## Impact

- **Code**: new `src/game/` module, new dynamic play route `app/play/[gameId].tsx`, new generic
  `GameScreen` component, Zustand store slice for the active session, navigation wiring from the
  Play tab and World tab to the route.
- **APIs**: `@/data` `ContentPack` gets its first consumer in the engine; engine reads
  `GameDefinition`, `LevelDefinition`, `QuestionDefinition`, `RewardDefinition` (read-only,
  normalized through content pack indexes).
- **Dependencies**: none added — uses existing Zustand, TanStack Query, design-system, and the
  Stage 01 shell. No new backend, no Firebase reads/writes, no AI calls, no new assets or fonts.
- **Docs**: `README.md` Stage 06 section, `design.md`, `tasks.md`, `acceptance-evidence.md`;
  `openspec validate game-engine-v1 --type change` must pass.
- **Out of scope (future stages)**: real first-games content (07), world building/game selection
  UI (08), progression & reward persistence (09), child profile (10), parent dashboard (11),
  offline sync (12).