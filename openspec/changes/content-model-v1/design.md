## Context

Stage 01–03 introduced a placeholder content boundary (`ContentProvider` → `BundledContentProvider`)
whose `ContentPack` only carried `challenges: { id, kind }[]`. The World tab counts that list, and
Stage 05's roadmap (05-content-model-v1) requires the full content domain as a typed, versioned,
data-driven contract — "Firestore/content schemas for worlds, skills, games, levels, questions,
rewards, characters, world items, achievements, and assets" — with acceptance "content can change
without changing game UI code". See proposal.md for motivation; the `content-model` delta spec
defines the required behavior.

## Goals / Non-Goals

**Goals:**
- A single typed `ContentPack` model in `src/data/model/` covering worlds, skills, games, levels,
  questions, rewards, characters, world items, achievements, and assets.
- Runtime validation (`validateContentPack`) with typed structural errors, applied at the bundled
  provider boundary and unit-tested.
- Re-author the bundled pack to the new model (five foundation skills seeded; games/levels/etc.
  empty until their owning stages) with a bumped content shape and `schemaVersion: 1`.
- Minimal World-tab consumption update that preserves its loading/empty/error behavior and strings.
- Zero new dependencies, zero Firebase/env/network changes.
No game engine (06), first games (07), world building (08), progression (09), content management
pipeline (14) scope.

**Non-Goals:**
- No authored game/question content, world layouts, reward rules, or achievement logic.
- No Firestore reads/writes or remote content channel (that is the 14 content-management stage).
- No per-question APIs or AI calls.
- No new assets, fonts, or runtime audio/image pipelines.

## Decisions

### 1. Content model lives in `src/data/model/` and replaces `ChallengeDefinition`
Entities (all with `id: string`): `ContentPackMeta` (`schemaVersion`, `version`, `packName`,
`locale`), `SkillDefinition` (`id`, `key` ∈ the five foundation skills, `name`), `GameDefinition`
(`id`, `kind` ∈ the five roadmap game kinds, `name`, `skillIds[]`), `WorldDefinition` (`id`,
`name`), `LevelDefinition` (`id`, `gameId`, `order`, `questionIds[]`), `QuestionDefinition` (`id`,
`gameId`, optional `levelId`, `order`, `kind`, `prompt`, optional `options[]`),
`RewardDefinition` (`id`, `kind` ∈ collectible|badge|currency, `name`), `CharacterDefinition` (`id`,
`name`, `emblem`, optional `assetId`), `WorldItemDefinition` (`id`, `worldId`, `kind`, `name`,
optional `assetId`), `AchievementDefinition` (`id`, `key`, `name`, optional `description`),
`AssetDefinition` (`id`, `kind` ∈ image|audio|riv, `path`), and the aggregate `ContentPack`.
`src/data/types/content.ts` re-exports the model so existing `@/data` imports keep working.
- Rationale: mirrors the roadmap's entity list exactly; keeps the stable contract (game kind ids,
  skill keys, asset kinds) that later engines/authoring consume; one pack type through the facade.
- Alternative: keep the flat `challenges` shape and add loose `Record<string, unknown>` blobs
  (rejected: defeats typing and "content can change without UI code"); a per-schema Firestore model
  now (rejected: no backend channel until Stage 14).

### 2. `validateContentPack` returns typed results, never throws
`validateContentPack(pack: unknown): ContentPackValidationResult` where the result is
`{ ok: true; errors: [] } | { ok: false; errors: ContentPackError[] }` and
`ContentPackError = { path: string; message: string }`. Checks (in order): `meta` is a well-formed
object with supported `schemaVersion` (=== `SUPPORTED_SCHEMA_VERSION = 1`) and non-empty
`version`/`packName`/`locale`; every entity collection is an array; ids are globally unique across
all collections; referential integrity — each `game.skillIds` entry exists in `skills`, each
`level.gameId` in `games`, each `level.questionIds` entry in `questions`, and each such question
belongs to that level's game; each `question.gameId` in `games` and optional `question.levelId` in
`levels` with matching game; each `item.worldId` in `worlds`; `pick-one` questions require ≥2
`options`; assets have non-empty `path`. This mirrors the typed-result pattern used by
`src/parents/validation.ts`.
- Rationale: engines/UI consume only valid packs; failures are inspectable, testable, and cannot
  crash startup; the provider remains synchronous and offline.
- Alternative: `class ContentPackError extends Error` thrown at load (rejected: a corrupt pack
  would break every consumer and the World tab's error state relies on query results, not throws).

### 3. Providers validate, and expose schema version + validation
`ContentProvider` gains `readonly schemaVersion: number` and `validate(): ContentPackValidationResult`.
`BundledContentProvider` imports the raw JSON, runs `validateContentPack` once at provider
construction, and serves the pack; `getContentPack()` returns the already-valid strong-typed pack.
A separate `validateContentPack` export (and the JSON being loadable without a provider) lets
offline unit tests validate crafted packs directly.
- Rationale: the provider boundary is where malformed packs are caught (spec scenario 3.1);
  keeping `getContentPack()` synchronous preserves the Stage 01 "no network at startup" guarantee.
- Alternative: validate lazily on each `getContentPack` (rejected: repeatable cost on the hot path).

### 4. Bundled pack seeds skills only; everything else stays empty
`src/data/bundled/content-pack.json` is re-authored to the new schema with `meta.version: "0.0.0"`,
`meta.schemaVersion: 1`, `locale: "en"`, the five foundation `SkillDefinition` rows
(numeracy/reading/logic/science/creativity), and empty `worlds`/`games`/`levels`/`questions`/
`rewards`/`characters`/`items`/`achievements`/`assets` arrays. The placeholder GameKind ids come
from the roadmap's Initial Games so later stages don't re-key.
- Rationale: seeding skills keeps the World tab meaningful without inventing game content owned by
  Stages 06–08; empty collections are valid per the validator.
- Alternative: seed full games/questions (rejected: pulls first-games scope into Stage 05).

### 5. World tab consumes the model with behavior preserved
`app/(tabs)/world.tsx` keeps `useContentPack`, its pending/error/empty states, and its strings;
the non-empty branch now reports `skills.length` and `games.length` ("N skills · M games ready to
explore.") instead of counting the removed `challenges`. With games empty this stage the tab shows
the existing "Worlds are on their way" empty state exactly as Stage 03/04 still render.
- Rationale: only the authoritative cold-path consumer touches the shape change; no new screens,
  routes, or game UI.
- Alternative: leave `world.tsx` on `challenges` (rejected: it would not compile after the type
  change; the contract consumer must follow the contract).

## Risks / Trade-offs

- **Model churn when the engine lands (Stage 06)** → entity shapes are deliberately minimal
  (ids + references + stable enum keys); the engine can broaden payloads without re-keying content.
- **Validation misses a real-authoring edge** → validator is structural by design (uniqueness,
  references, required fields); semantic question-shape rules live in the engine stage and can be
  added as validator rules later without schema changes.
- **Empty game collections look like "nothing shipped"** → intentional: content ownership is later
  stages; the five seeded skills and versioned pack prove the pipeline end-to-end.

## Migration Plan

Type-only + data migration over a single commit on `qa`: the `content-model` change is additive
(new `src/data/model/`, provider methods) and the bundled JSON is re-authored in the same change, so
there is no intermediate broken state. Rollback = revert the change; `ContentPack` returns to the
`challenges` shape and `world.tsx` to its previous count. No data, env, or route migration.

## Open Questions

- None. (Whether `schemaVersion` should also gate Firestore-side documents is moot until the Stage
  14 content channel; the validator already keys on it.)