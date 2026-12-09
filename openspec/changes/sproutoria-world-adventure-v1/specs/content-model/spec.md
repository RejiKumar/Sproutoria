## Purpose

The content model gains optional collections for chapters, world locations, and adventures. This change
records that the model stays versioned, behaviour-neutral, and backward compatible, and that malformed
new data is rejected rather than ignored.

## ADDED Requirements

### Requirement: New content collections are optional and additive

`ContentPack` SHALL support optional `locations`, `chapters`, and `adventures` collections. A pack that
omits them SHALL validate and behave identically to a pack from before this change, and the pack
version SHALL distinguish a pack that declares them. Adding a collection SHALL NOT require changing any
existing field, and SHALL NOT change the behaviour of `questionsForLevel`, `levelsForGame`, or level
access.

#### Scenario: Omitted collections behave as before
- **WHEN** a pack without the new collections is used
- **THEN** existing play, unlock, and world behaviour is unchanged

#### Scenario: Declaring a collection is recorded in the version
- **WHEN** a pack declares locations, chapters, or adventures
- **THEN** the pack's version identifies that declaration

#### Scenario: A malformed collection fails validation
- **WHEN** a declared collection contains an item that violates the schema or an unresolvable reference
- **THEN** validation fails and the issue names the collection and item
