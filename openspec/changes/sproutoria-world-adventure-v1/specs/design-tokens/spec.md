## Purpose

Sproutoria is a premium storybook adventure world, not a preschool dashboard. This change adds the brand
palette and world-surface roles to the single token source, and makes the no-truncation rule explicit for
world and adventure labels.

## ADDED Requirements

### Requirement: Sproutoria brand palette and world surface roles are tokens

The token source SHALL define the Sproutoria brand palette and the semantic roles the world and
adventure surfaces need - place surface, place development stage, growth, discovery, creation, and locked
or gated state - alongside the existing primary, danger, text, and border roles. Screens SHALL read these
roles from tokens and SHALL NOT hard-code brand colours or per-place colours.

#### Scenario: World surfaces read roles from tokens
- **WHEN** a world location renders its surface and development state
- **THEN** every colour it uses resolves to a token role

#### Scenario: Place colours are not hard-coded
- **WHEN** a new world location is added
- **THEN** no screen change is required to colour it

#### Scenario: State is not conveyed by colour alone
- **WHEN** a location is locked, gated, or developed
- **THEN** the state is also conveyed by text or shape, so colour is not the only signal

### Requirement: World and adventure labels render in full

A world location name, chapter title, adventure title, and stage name SHALL render their full text.
Truncation with an ellipsis SHALL NOT be used for these labels, and the label area SHALL be wide enough
for the authored names. A game name SHALL wrap rather than clip.

#### Scenario: A long place name is shown in full
- **WHEN** a world location's authored name needs more than one line
- **THEN** the name wraps and every character is visible

#### Scenario: Long chapter and stage titles are shown in full
- **WHEN** a chapter or stage title is long
- **THEN** it wraps within its container and is not clipped or ellipsized

#### Scenario: Short names are unchanged
- **WHEN** a name is short
- **THEN** it renders on a single line with no unnecessary wrapping
