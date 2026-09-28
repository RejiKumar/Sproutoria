## Purpose

Sproutoria adds a narrative layer around the existing `Skill -> Game -> Level -> Question` spine
without restructuring it. This capability specifies the authored content model for chapters, world
locations, and cross-skill adventures, and the rule that keeps the hierarchy extensible: the level list
remains the single source of truth and chapters are a grouping view over it.

## ADDED Requirements

### Requirement: The content model is extended additively

`ContentPack` SHALL support chapters, world locations, and adventures as optional collections. A pack
that omits every new collection SHALL continue to validate and SHALL behave as before, and validation of
an existing pack SHALL NOT require any new field. Validation SHALL reject a new collection that is
present but malformed, rather than silently ignoring it.

#### Scenario: An existing pack still validates
- **WHEN** a pack written before this change is validated
- **THEN** validation succeeds and no new field is required

#### Scenario: A malformed new collection is rejected
- **WHEN** a pack includes a chapter or adventure that violates the schema
- **THEN** validation fails with an issue identifying the offending collection and item

#### Scenario: References must resolve
- **WHEN** a chapter, adventure, or stage references a game, level, skill, or reward id
- **THEN** validation fails if that id does not exist in the same pack

### Requirement: Chapters group levels without changing the level spine

A chapter SHALL group a contiguous run of levels of one game and SHALL declare its order, title, and
whether it is a finale. Chapter membership SHALL be derived from level order, not from a second nested
list of levels. A game SHALL support any number of levels with no encoded maximum, and a chapter size
SHALL be an authoring choice rather than a code constant.

#### Scenario: Chapters are derived from level order
- **WHEN** chapters are computed for a game
- **THEN** each chapter is a contiguous slice of that game's existing ordered levels

#### Scenario: A partial trailing chapter is allowed
- **WHEN** a game has a level count that is not a multiple of the chapter size
- **THEN** a shorter final chapter is produced and the final chapter is marked as the finale

#### Scenario: One hundred levels render as a bounded list
- **WHEN** a game has one hundred levels
- **THEN** the chapter listing renders a bounded number of entries rather than one entry per level

#### Scenario: Level order remains authoritative
- **WHEN** a chapter and the level list disagree
- **THEN** the level list's order is used and the chapter contributes only title and finale metadata

### Requirement: Adventures define ordered challenge stages

An adventure SHALL have an id, title, narrative framing, an ordered list of challenge stages, the
rewards granted on completion, and the world change that completion causes. Each stage SHALL reference a
game and a level rather than embedding its own questions, so every question continues to come from the
validated content pack.

#### Scenario: A stage references validated content
- **WHEN** an adventure declares a stage
- **THEN** the stage's game and level exist in the pack and the stage carries no embedded question data

#### Scenario: Stage order is authored
- **WHEN** an adventure is played
- **THEN** stages are attempted in the authored order

#### Scenario: Completion declares consequences
- **WHEN** an adventure is declared
- **THEN** it declares the rewards it grants and the world location it changes, both by authored id

### Requirement: Skills carry authored learning metadata

A skill SHALL be able to declare its subskills and the misconception tags its questions can test. This
metadata SHALL be authored content consumed by the learning engine, and SHALL remain optional so existing
packs are unaffected.

#### Scenario: Subskills are optional
- **WHEN** a skill declares no subskills
- **THEN** validation succeeds and mastery for that skill is computed from whole-level outcomes

#### Scenario: Misconception tags are authorable
- **WHEN** an author tags a question with a misconception
- **THEN** the learning engine can select that tag's recovery content for a child who made the mistake
