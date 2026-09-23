## Purpose

Defines the typed, versioned, validated data contract for WonderSprout content — the single pack shape that worlds, skills, games, levels, questions, rewards, characters, world items, achievements, and assets ship in, and that engines render from without touching UI code.

## ADDED Requirements

### Requirement: The content model is a typed, versioned ContentPack
WonderSprout SHALL define a `ContentPack` type covering the content domain entities (worlds, skills, games, levels, questions, rewards, characters, world items, achievements, assets), each with stable ids, plus a `meta` block carrying `schemaVersion`, `version`, `packName`, and `locale`. Surfaces SHALL read content only from this pack type via the `src/data` facade.

#### Scenario: A consumer reads a typed content pack
- **WHEN** a screen or engine reads content from the provider
- **THEN** it receives fully populated, typed entity collections (no `undefined`/missing members) and the pack `meta` describes its version and schema.

#### Scenario: Content changes without UI code changing
- **WHEN** a content pack is re-authored (new games/levels/questions added or removed)
- **THEN** rendering code that consumes the pack types works without modification as long as ids, references, and the schema version remain valid.

### Requirement: Content packs validate at runtime
WonderSprout SHALL validate content packs before they are exposed to engines/UI. Validation SHALL check the supported `schemaVersion`, non-empty `meta`, globally unique entity ids, and reference integrity (games→skills, levels→games, levels→questions, questions→games/levels, items→worlds), and SHALL return a typed result of structural errors instead of crashing.

#### Scenario: A malformed pack is rejected with typed errors
- **WHEN** a pack has an unsupported schema version, duplicate ids, a dangling reference, or a missing required field
- **THEN** validation returns `{ ok: false, errors: [...] }` with human-readable per-error messages, and no game/UI code observes malformed data.

#### Scenario: A well-formed pack passes
- **WHEN** a pack satisfies the schema
- **THEN** validation returns `{ ok: true, errors: [] }`.

### Requirement: Bundled content is validated at the provider boundary
The bundled content provider SHALL validate the pack it ships before serving it, and SHALL require external validation of any pack before it reaches gameplay code.

#### Scenario: The bundled snapshot is provably valid
- **WHEN** the bundled `content-pack.json` is loaded
- **THEN** it is a valid `ContentPack` per `validateContentPack` (tested).

### Requirement: The content model stays behavior-neutral
The content model SHALL describe data only: no game-engine logic, no world-building side effects, no progression rewards rules, no Firestore reads/writes, and no AI calls.

#### Scenario: Model code is pure data + validation
- **WHEN** content-model code runs
- **THEN** it defines types and validates packs without initiating network/Firestore access, mutating state, or encoding gameplay behavior.

### Requirement: Android-first, no content pipeline dependencies
The content model SHALL ship as a validated bundled pack with no new dependency, network fetch, or runtime asset pipeline required for ordinary playback.

#### Scenario: Offline synchronous access
- **WHEN** the app reads content at startup or during ordinary use
- **THEN** it reads the bundled, validated pack synchronously with no network call.`