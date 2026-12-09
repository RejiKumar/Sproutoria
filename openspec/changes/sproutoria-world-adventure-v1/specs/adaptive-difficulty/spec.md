## Purpose

The repository has two level selectors that had drifted into overlapping responsibilities, and the play
route had stopped using the spec-mandated one. This change makes the difference explicit so the specs
cannot be read as contradicting each other: a **playable** level answers "what does tapping Play start",
and a **recommended** level answers "what should this child practise, given mastery".

## MODIFIED Requirements

### Requirement: Deterministic level recommendation

The system SHALL resolve a child's next level through two distinct, independently tested pure functions
with non-overlapping meanings. `nextPlayableLevel(pack, state, gameId)` SHALL return the first accessible
unplayed level, or the most recent accessible level when every accessible level has been played, and
SHALL never return a `locked` or `gated` level. `recommendLevel(pack, state, gameId)` SHALL be
deterministic for identical inputs, SHALL operate only on unlocked levels, and SHALL follow the mastery
frontier: on a fresh start it SHALL select the first level; otherwise it SHALL select the lowest-order
unlocked level that is not yet mastered; when every unlocked level is mastered it SHALL select the
highest-order unlocked level. Both functions SHALL be covered by a unit-tested decision matrix covering
every branch. `recommendedLevel(pack, state, gameId)` in the level gate SHALL continue to report the next
level to play together with the level a reward is working towards, and SHALL NOT be used to describe
mastery.

#### Scenario: Fresh child starts at the first level
- **WHEN** the child has no plays for the game
- **THEN** the recommended level is the game's first level with reason `first`

#### Scenario: Unmastered frontier level is selected
- **WHEN** the lowest-order unlocked level has been played but is not yet mastered
- **THEN** the recommended level is that level with reason `practice`

#### Scenario: Mastered level advances to the next level
- **WHEN** the current level is mastered and the next level is unlocked and unplayed
- **THEN** the recommended level is the next level with reason `next`

#### Scenario: Everything mastered stays on the top level
- **WHEN** every unlocked level for the game is mastered
- **THEN** the recommended level is the highest-order unlocked level with reason `practice`

#### Scenario: Recommendation never exceeds the unlock frontier
- **WHEN** the pack contains levels beyond the child's unlocked set
- **THEN** no recommendation selects a locked level

#### Scenario: The playable level differs from the recommended level
- **WHEN** a child has played a level without mastering it and a later level is unlocked
- **THEN** `nextPlayableLevel` returns the later level and `recommendLevel` returns the unmastered level

#### Scenario: The playable level never regresses a progressing child
- **WHEN** a child has completed several levels of a game and opens it again
- **THEN** `nextPlayableLevel` returns the next unplayed level rather than resetting to level one

### Requirement: Sessions use the recommended level

A session launcher SHALL select its starting level by intent. The play route SHALL start at
`nextPlayableLevel` and SHALL fall back to the game's first level only when that selector returns no
level, and SHALL never start a `locked` or `gated` level. The adventure runner SHALL start each challenge
stage at `recommendLevel` for that stage's game so the mastery frontier governs practice. Both launchers
SHALL preserve the existing `startSession` effect and the existing route error, empty, and loading
states.

#### Scenario: Play route starts at the playable level
- **WHEN** a child opens a game through a world location or adventure handoff to the play route
- **THEN** the session is created at the playable level with that level's questions

#### Scenario: Play route honours an explicitly requested level
- **WHEN** the route is opened with a requested level that is accessible
- **THEN** that level is used instead of the playable level

#### Scenario: Play route refuses an inaccessible level
- **WHEN** the route is opened with a requested level that is locked or gated
- **THEN** the session does not start at that level and the accessible fallback is used

#### Scenario: Adventure stage uses the mastery frontier
- **WHEN** an adventure stage begins for a game
- **THEN** the stage's level is selected by `recommendLevel` for that game
