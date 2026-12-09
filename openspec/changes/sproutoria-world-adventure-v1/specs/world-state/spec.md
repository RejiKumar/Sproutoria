## Purpose

The world is the child's home surface, not a backdrop. Skills map to places, learning develops places,
and rewards change the world. This capability specifies how a place's state is derived from persisted
progression so the world can never drift from the truth, and it adds the missing level lifecycle states
so a screen can render a level's situation without inferring it from text.

## ADDED Requirements

### Requirement: World locations are authored and map skills to places

`ContentPack` SHALL support authored world locations, each with an id, name, description, artwork
reference, and the skills developed there. A game or skill SHALL map to a location by authored data
SHALL NOT be hard-coded in UI code. The authored set SHALL include the five canonical places
`Number Village`, `Story Forest`, `Discovery Lab`, `Puzzle Peaks`, and `Creation Garden`.

#### Scenario: Locations come from the pack
- **WHEN** the world surface renders
- **THEN** the places shown are read from the content pack and no place is hard-coded in a screen

#### Scenario: A skill resolves to its place
- **WHEN** a place is selected for a game or skill that has an authored location mapping
- **THEN** that place is the one rendered for that game or skill

#### Scenario: A skill with no mapping is handled
- **WHEN** a game or skill has no authored location mapping
- **THEN** the world renders a defined fallback state rather than omitting the game or throwing

### Requirement: World state is derived from persisted progression

A location's state SHALL be computed by a pure function of the content pack, the child's persisted
progression, and the location id. No world state SHALL be stored as an independent source of truth, and
no in-memory world store SHALL exist. Reward totals SHALL be read only through the shared progression
resource selector so the world and progress surfaces cannot disagree.

#### Scenario: Location development follows progression
- **WHEN** a child completes levels in a skill
- **THEN** the mapped location renders a more developed state

#### Scenario: Two surfaces agree
- **WHEN** the world surface and the progress section both show reward totals for the same child
- **THEN** the values are identical because both read the same selector

#### Scenario: Deriving state is side-effect free
- **WHEN** world state is derived
- **THEN** deriving it performs no writes and does not mutate the progression state it is given

### Requirement: Level access states are total over the session lifecycle

Level access SHALL be reported as one of `free`, `in-progress`, `mastered`, `unlocked`, `gated`, or
`locked`, and the reported state SHALL be sufficient on its own to render a level's situation. A screen
SHALL NOT infer level state by matching caption or label text.

#### Scenario: A started level reports in-progress
- **WHEN** a child has started but not completed a level
- **THEN** that level's access is `in-progress`

#### Scenario: A completed level reports mastered
- **WHEN** a child has completed a level
- **THEN** that level's access is `mastered`

#### Scenario: A new level reports the unlocked or free state
- **WHEN** a child has never played an accessible level
- **THEN** that level's access is `free` when it is within the free limit and `unlocked` otherwise

#### Scenario: Rendering does not read captions
- **WHEN** a level's access is displayed
- **THEN** the displayed state comes from the access value and no caption string is compared to derive it

### Requirement: The next playable level and the recommended level are distinct

The app SHALL expose two distinct, independently tested level selectors with different meanings. The
playable level SHALL be the first accessible unplayed level, or the most recent accessible level when all
accessible levels are played. The recommended level SHALL follow the mastery frontier defined by
`adaptive-difficulty`. No screen SHALL use one while describing the other.

#### Scenario: A child still practising is sent back
- **WHEN** a child has played a level but has not mastered it and a later level is unlocked
- **THEN** the recommended level is the unmastered level while the playable level is the later level

#### Scenario: Both selectors are pure
- **WHEN** either selector is called with identical inputs
- **THEN** it returns the same result
