## Purpose

Makes the level model explicit and arbitrary — Skill/Category → Game → Level → Questions — with
deterministic difficulty, and adds the product's free/gated split: levels 1–10 free, level 11 and
beyond unlocked only through a rewarded-unlock transaction behind a replaceable reward provider.

## ADDED Requirements

### Requirement: A category holds many games, a game holds many levels, a level holds questions

The content model SHALL keep `Skill → Game → Level → Question` as a hierarchy with no encoded maximum
level count, and the UI SHALL derive every level list, count, and ordering from the content pack. No
component may hardcode a level total or a maximum.

#### Scenario: A game exposes many levels in order

- **WHEN** a game declares more than a handful of levels
- **THEN** the play and world surfaces list them ordered by level number, derived from the pack

#### Scenario: The level count is data, not a constant

- **WHEN** a game is authored with 100 levels
- **THEN** it is represented and navigable with no architecture or schema change

### Requirement: Each level carries a stable id, number, and optional difficulty

`LevelDefinition` SHALL carry a stable `id`, a 1-based `order`, its `questionIds`, optional `rewardIds`,
and an optional `difficulty` integer. The validator SHALL accept `difficulty` when it is a non-negative
integer and reject other values. Unlock state SHALL come from progression, never from content.

#### Scenario: A valid difficulty is accepted

- **WHEN** a level declares `difficulty: 3`
- **THEN** the pack validates and the level exposes that difficulty

#### Scenario: A malformed difficulty is rejected

- **WHEN** a level declares `difficulty: "hard"`
- **THEN** validation fails on that level's `difficulty`

#### Scenario: Difficulty is optional

- **WHEN** a level omits `difficulty`
- **THEN** the pack still validates and callers fall back to a default

### Requirement: Existing questions continue to work in the level-aware structure

Authoring SHALL migrate by extension, never by deletion: every previously bundled question id SHALL
remain present and referenced by a level, and the bundled pack SHALL stay valid.

#### Scenario: No previously authored question is dropped

- **WHEN** levels are added to reach the gated range
- **THEN** every question id that existed before still exists and is referenced by a level

### Requirement: Level access is a single deterministic rule

Access SHALL be computed by one pure function from the content pack and progression state. Levels 1–10
are free and follow normal progression (the first level, then each level after the previous one has been
played). Levels 11+ are gated until that specific level has a recorded rewarded unlock, after which the
same normal progression rule applies. The free limit SHALL be a named constant, not a hardcoded 100.

#### Scenario: The first level is free

- **WHEN** a child has no progression for a game
- **THEN** level 1 is accessible

#### Scenario: Free levels follow normal progression

- **WHEN** level 3 of a game has been played and level 3 is within the free range
- **THEN** level 4 is accessible and level 5 is not yet accessible

#### Scenario: A level beyond the free limit is gated

- **WHEN** a child could otherwise reach level 11
- **THEN** level 11 is gated and not accessible

#### Scenario: A rewarded unlock opens only that level

- **WHEN** level 11 has a recorded rewarded unlock
- **THEN** level 11 is accessible and level 12 remains gated

### Requirement: Gated levels are unlocked through a replaceable reward provider

A `RewardProvider` seam SHALL grant a level unlock in exchange for a rewarded view. The only
implementation available now SHALL be an explicitly development/test provider, and production SHALL
resolve to a disabled provider that fails safe. The app SHALL never claim a real ad was watched, and a
child SHALL never be able to pay: the seam grants a level unlock only, and purchases remain parent-only.

#### Scenario: No reward provider is available

- **WHEN** a child taps the unlock action for a gated level and no provider is available
- **THEN** the attempt resolves as unavailable, no unlock is recorded, and the UI states that rewards
  are not available

#### Scenario: The development provider is clearly marked

- **WHEN** the development/test reward provider is the active one
- **THEN** the unlock action is labelled as a test/development reward and never as a real advertisement

#### Scenario: Production fails safe

- **WHEN** the app runs in the prod environment
- **THEN** the reward provider is disabled regardless of any feature flag and no unlock can be granted

### Requirement: Unlock state is persisted with the rest of progression

A granted unlock SHALL be recorded in the persisted progression state per level, survive an app
restart, and be idempotent: replaying the same unlock transaction records it once.

#### Scenario: An unlock survives a restart

- **WHEN** a level is unlocked and the app is restarted
- **THEN** the level is still accessible

#### Scenario: Replaying an unlock changes nothing

- **WHEN** the same unlock is granted twice
- **THEN** the recorded unlock set is unchanged

### Requirement: No child-directed purchase surface is added

The reward unlock SHALL be a child-facing progression action only. No purchase control may appear
outside the parent gate, and the reward seam SHALL NOT invoke billing.

#### Scenario: The child play path offers no purchase

- **WHEN** a child browses gated levels
- **THEN** the only action is the reward unlock, with no purchase control and no billing call
