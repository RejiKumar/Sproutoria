## Purpose

Gives every child a distinct, child-safe experience on the family device: the active child's avatar,
nickname, and age band are presented on Home, child preferences (currently the selected world)
persist on-device per child, the World tab renders the child's selected world, and a completed play
session is recorded under the active child only — never anonymously.

## ADDED Requirements

### Requirement: Child profile presentation
The system SHALL present the active child's avatar, nickname, and age band together in a child-facing
profile card on Home, distinct from any parent controls.

#### Scenario: Active child shown as a profile card
- **WHEN** a child profile is active
- **THEN** Home renders a profile card with the child's avatar badge, nickname, and age band
- **AND** the card offers a start action that opens the Play tab

#### Scenario: No active child keeps the setup empty state
- **WHEN** no child profile is active
- **THEN** Home keeps its setup empty state with a link to the parent area

### Requirement: Child session scoping
The system SHALL record a completed session's progression under the active child only, and SHALL NOT
write progression when no child is active.

#### Scenario: Session completes with an active child
- **WHEN** a session completes while a child is active
- **THEN** the outcome is recorded into that child's progression only
- **AND** no other child's progression changes

#### Scenario: Sessions isolate per child
- **WHEN** two children play on the same device
- **THEN** each child's progression (bests, totals, collected rewards, achievements) stays isolated

#### Scenario: No active child never writes
- **WHEN** a session completes while no child is active
- **THEN** the session still plays but no progression is recorded and state remains empty

#### Scenario: Legacy anonymous progression is discarded
- **WHEN** a persisted payload from the previous shared shape is loaded
- **THEN** it is treated as non-attributable and discarded, never assigned to any child

### Requirement: Child preferences persist on-device
The system SHALL persist child preferences on device, keyed per child, without any Firestore or
network access.

#### Scenario: Preference survives restart and is per child
- **WHEN** a child sets a preference
- **THEN** the value persists across app restarts for that child only
- **AND** another child's preferences are unaffected

#### Scenario: Unknown preference payloads are normalized
- **WHEN** a stored preference payload is missing or malformed
- **THEN** the child's preferences fall back to safe defaults

### Requirement: Selected world drives the World tab
The system SHALL resolve the child's selected world from their preferences and render it through the
Stage 08 `buildWorldState` contract, falling back to the pack's default world deterministically.

#### Scenario: Known selected world rendered
- **WHEN** a child's preference selects a world present in the pack
- **THEN** the World tab renders that world's map and the active child's collected rewards

#### Scenario: Unknown or unset selection falls back
- **WHEN** the selected world id is missing or not present in the pack
- **THEN** the World tab renders the pack's first world instead

### Requirement: Avatar presentation is deterministic
The system SHALL render the curated avatar set with a stable presentational label and initial derived
only from the avatar id, never requiring assets or free-form strings.

#### Scenario: Known avatar id renders its label and initial
- **WHEN** presenting an avatar id from the curated set
- **THEN** the avatar shows its curated label and initial

#### Scenario: Unknown avatar id uses a safe fallback
- **WHEN** presenting an unknown avatar id
- **THEN** a neutral fallback label and initial are used and no crash occurs