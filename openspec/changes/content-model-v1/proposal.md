## Why

Stage 01–03 shipped a `ContentPack` that models only a flat `challenges: { id, kind }[]` list — a
placeholder shape the World tab counts. The Stage 05 roadmap (*05-content-model-v1*) locks the
content domain: "Firestore/content schemas for worlds, skills, games, levels, questions, rewards,
characters, world items, achievements, and assets", with acceptance "content can change without
changing game UI code". Building the typed model now gives the game engine (06), first games (07),
world building (08), and progression (09) a stable, validated contract that games render from
instead of hardcoded per-screen content.

## What Changes

- Add a **typed content model** in `src/data/model/` describing every roadmap entity — `ContentPack`
  with `meta`, `skills`, `worlds`, `games`, `levels`, `questions`, `rewards`, `characters`,
  `items`, `achievements`, and `assets` — replacing the temporary `challenges` placeholder while
  `ContentPack` stays the single pack type consumed through the `src/data` facade.
- Add **runtime validation** (`validateContentPack`) enforcing the schema: supported
  `schemaVersion`, non-empty meta, globally unique entity ids, and reference integrity
  (games→skills, levels→games, levels→questions, questions→games/levels, items→worlds,
  assets→paths). Invalid packs resolve to typed errors rather than crashing the app.
- **Providers validate**: the `ContentProvider` interface exposes `validate()` and
  `schemaVersion`; `BundledContentProvider` validates its bundled JSON so a malformed pack fails
  loudly in tests and development while ordinary startup stays offline and synchronous.
- **Re-author the bundled pack** to the new model: the five foundation skill rows (safe seed
  content, stable keys) with empty worlds/games/levels/etc. so later stages own their content.
- **Update the World tab** minimally to consume the new model (skill/game counts) with the same
  loading/empty/error states and test-anchored strings preserved.
- Keep guardrails: no new dependencies, no Firestore/network/env changes, no game-engine (06),
  world-building (08), or progression (09) functionality — only the data contract they consume.

## Capabilities

### New Capabilities
- `content-model`: The typed, validated data contract for worlds, skills, games, levels,
  questions, rewards, characters, world items, achievements, and assets — the single pack shape
  content ships in and engines render from.

### Modified Capabilities
- None. Main spec files do not exist yet (`openspec/specs/` is empty); this change carries its own
  delta spec alongside `design-system-v1` and earlier changes.

## Impact

- **New/modified source**: new `src/data/model/` (entity types, validation, results); updated
  `src/data/types/content.ts` re-exports the model; updated `ContentProvider` +
  `BundledContentProvider`; updated `src/data/bundled/content-pack.json`; minimal `app/(tabs)/world.tsx`
  consumption update. No auth, routing, or design-system changes.
- **Dependencies**: none added.
- **Environment**: no `.env`/Firebase changes.
- **Tests**: new validation suite (`src/data/__tests__/validate.test.ts`); updated
  `bundled.test.ts` and `hooks.test.tsx` for the new shape.
- **Documentation**: README updated with the Stage 05 content-model description.
- **Removals/avoidance**: drop the flat `ChallengeDefinition` placeholder; no per-question reads,
  no Firestore writes, no engine/world/progression logic, no AI calls, no real authored content
  pipeline (that is the Stage 14 content-management scope).