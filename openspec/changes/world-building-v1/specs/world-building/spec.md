## Purpose

Defines the data-driven child world: a map of zones with placeable items that unlock and visibly
appear when gameplay rewards are earned, plus the in-memory reward-collection state and the
presentational world map. Persistence is out of scope (Stage 09).

## ADDED Requirements

### Requirement: World content is data-driven with zones and items
The system SHALL derive the World tab's map from content-pack data: a `WorldDefinition`, its
`WorldItemDefinition`s grouped into ordered zones, each item optionally declaring an `unlockRewardId`.

#### Scenario: A world's zones and items are derived from the pack
- **WHEN** the World tab loads a pack that contains a world with items
- **THEN** it renders the world's zones (in first-seen pack order) and each zone's items (in pack
  order), plus a placed/total count

#### Scenario: Reward-linked items are validated
- **WHEN** a world item declares an `unlockRewardId`
- **THEN** the pack validates only if that id exists in the pack's rewards, otherwise validation
  returns a typed error

### Requirement: Earned rewards unlock items in-memory
The system SHALL track reward ids collected during the app run and SHALL flag a world item as locked
until its `unlockRewardId` has been collected.

#### Scenario: Completing a level places its rewards in the world
- **WHEN** a play session completes
- **THEN** the resolved rewards' ids are added to the in-memory collection
- **AND** the World tab shows the item locked to those rewards as unlocked

#### Scenario: Locked vs unlocked rendering
- **WHEN** an item has an `unlockRewardId` not yet collected
- **THEN** the item renders as locked (muted placeholder)
- **WHEN** the reward is collected
- **THEN** the same item renders with its emblem and accent as unlocked

### Requirement: World tab preserves loading/empty/error/retry states
The system SHALL keep the World tab's existing pending/error/empty behavior and add the map only
when a world exists.

#### Scenario: No world leaves the empty state intact
- **WHEN** the pack contains no worlds
- **THEN** the World tab shows the existing "Worlds are on their way" empty state

#### Scenario: Pack failure stays error + retry
- **WHEN** the content pack fails to load
- **THEN** the World tab shows the error state with a retry that reloads the pack

### Requirement: Question options reset between questions
The system SHALL reset a question's picked/text options when the session advances to the next
question.

#### Scenario: Selection does not leak to the next question
- **WHEN** a child answers a question and the session proceeds to the next question
- **THEN** the next question's options render without the previous selection state