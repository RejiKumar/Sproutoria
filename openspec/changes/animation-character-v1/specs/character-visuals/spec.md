## Purpose

Renders data-driven character visuals from the content model — a Rive-backed sprite with fallback to
the emblem badge — and maps the child's avatar to a bundled character for the profile card, keeping
all visual selection free of per-screen hardcoding.

## ADDED Requirements

### Requirement: Content-driven character sprite
The app SHALL render a character as a `CharacterSprite`: given a `CharacterDefinition` and the content
pack, it SHALL resolve the optional `assetId` through `AssetDefinition`, and when that asset is
`kind: 'riv'` render the Rive file at its `path`; otherwise SHALL render the character's `emblem` in an
`AvatarBadge`-style tile.

#### Scenario: Riv asset present
- **WHEN** the character's asset resolves to an `AssetDefinition` of kind `riv` with a valid path
- **THEN** the sprite renders the Rive file and frames stay aligned to the current character state

#### Scenario: No riv asset or unknown asset
- **WHEN** the character has no `assetId`, the asset id is unknown, or the asset kind is not `riv`
- **THEN** the sprite renders the character `emblem` tile instead and never errors

### Requirement: Named character states
When a Rive sprite is active, the app SHALL drive it through a small named-state contract (`idle`,
`celebrate`) keyed to domain events (resting, session celebration); any unknown or missing state SHALL
be ignored safely without breaking the sprite render.

#### Scenario: Celebrate from a completion event
- **WHEN** a session completes and the active child's sprite is mounted
- **THEN** the sprite's state becomes `celebrate` for the duration of the celebration and returns to
  `idle` afterwards

#### Scenario: Unknown state requested
- **WHEN** a state name outside `idle`/`celebrate` is requested
- **THEN** the sprite stays in `idle` and renders without error

### Requirement: Avatar-to-character mapping
The child profile card SHALL map the child's avatar id to a bundled character id through an explicit,
tested mapping and render that character's sprite; avatar ids with no mapping SHALL keep the existing
avatar badge, so every avatar id always renders something valid.

#### Scenario: Avatar maps to a character
- **WHEN** the child's avatar id has an entry in the avatar→character mapping
- **THEN** the profile card renders that character's sprite

#### Scenario: Avatar without a mapping
- **WHEN** the child's avatar id has no mapping entry
- **THEN** the profile card renders the existing avatar badge and never throws