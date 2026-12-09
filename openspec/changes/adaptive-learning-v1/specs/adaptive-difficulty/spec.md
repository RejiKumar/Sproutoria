## Purpose

Deterministic, on-device difficulty adaptation: a pure decision engine picks the level a new play
session uses, based only on the child's local performance history, and explains its choice with a
stable reason and neutral copy. Bound to the existing unlock model — the engine never recommends a
level the child has not reached.

## ADDED Requirements

### Requirement: Deterministic level recommendation
The session launcher SHALL resolve the level a new session uses from a pure
`recommendLevel(pack, state, gameId)` function that is deterministic for identical inputs, operates
only on unlocked levels, and follows the mastery frontier: on a fresh start it SHALL select the first
level; otherwise it SHALL select the lowest-order unlocked level that is not yet mastered; when every
unlocked level is mastered it SHALL select the highest-order unlocked level. The function SHALL be
covered by a unit-tested decision matrix covering every branch.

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

### Requirement: Low-accuracy review recovery
When the most recently completed level for the game had a best accuracy below the review threshold,
the recommender SHALL keep the child on that same level (reason `review`) instead of advancing, and
SHALL continue to do so until the level's best accuracy recovers to at least the review threshold.
Review SHALL never select a level outside the unlocked set.

#### Scenario: Recent low accuracy keeps the level for review
- **WHEN** the child's most recently completed level has best accuracy below the review threshold
- **THEN** the recommended level is that same level with reason `review`

#### Scenario: Review ends once accuracy recovers
- **WHEN** the most recently completed level's best accuracy is at or above the review threshold
- **THEN** the recommender returns to the mastery frontier (no `review` reason)

### Requirement: Explainable mastery and copy
A `levelMastery(...)` helper SHALL report a level's plays, best accuracy, and a deterministic
`mastered` boolean (played at least the mastery play count with best accuracy at or above the mastery
accuracy threshold). A `explainRecommendation(...)` helper SHALL map the recommendation reason to a
bounded, age-neutral, deterministic string that the Play tab renders.

#### Scenario: Mastery thresholds are deterministic
- **WHEN** a level has reached the play count and accuracy thresholds
- **THEN** `mastered` is true; partial progress below either threshold is not mastered

#### Scenario: Recommendation copy is stable
- **WHEN** the same recommendation is explained twice
- **THEN** the copy is identical and references only the level order and reason

#### Scenario: Play tab renders the recommendation note
- **WHEN** the Play tab renders a game card
- **THEN** a short note shows the recommended level's order and reason

### Requirement: Sessions use the recommended level
`app/play/[gameId]` SHALL start every session at the level produced by `recommendLevel` and fall back
to the game's first level when no recommendation exists; the existing `startSession` effect and route
error/empty/loading states SHALL be preserved.

#### Scenario: Play route starts at the recommended level
- **WHEN** a child opens a game
- **THEN** the session is created with the recommended level and its questions