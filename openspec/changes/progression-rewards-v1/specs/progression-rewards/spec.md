## Purpose

Persists child progression on-device (stars, XP, per-game/level bests, collected rewards,
achievements, per-skill practice) with deterministic reward and unlock rules, and surfaces progress
in the Progress tab. Ordinary gameplay stays on-device; nothing here touches Firebase or the network.

## ADDED Requirements

### Requirement: Completed session outcomes persist on-device
The system SHALL record a completed session's outcome into a device-local persisted progression
store, updating game/level bests, totals, collected rewards, and skill practice.

#### Scenario: Recording a completed session updates bests and totals
- **WHEN** a session completes with a score and accuracy
- **THEN** the store updates the game/level bests (best score, best accuracy, best stars, plays),
  adds the XP/star earnings to totals, and remembers the completion time
- **AND** the change survives an app restart (persisted)

#### Scenario: Repeat plays keep the best and accumulate totals
- **WHEN** a level is played again with a lower score
- **THEN** the best score/accuracy/stars stay at their higher values while plays and totals accumulate

### Requirement: Reward and XP calculations are deterministic and pure
The system SHALL derive stars and XP from the outcome with pure functions only.

#### Scenario: Star bands are deterministic
- **WHEN** computing a stars award
- **THEN** accuracy ≥ 0.9 yields 3 stars, ≥ 0.5 yields 2 stars, else 1 star

#### Scenario: XP is a fixed formula
- **WHEN** computing XP
- **THEN** it equals `score + correct * 5 + rewardedIds.length * 15`

### Requirement: Collected rewards are persisted and drive the world
The system SHALL persist collected reward ids and expose them to the World tab as the source of
truth for placed (unlocked) world items.

#### Scenario: Rewards earned in a session appear after restart
- **WHEN** a completed session declared rewards
- **THEN** the reward ids are stored in the persisted progression
- **AND** the World tab renders the corresponding world items as unlocked after a restart

### Requirement: Level unlocks and achievements are deterministic
The system SHALL derive unlocked levels and earned achievements from content + progression with
pure functions.

#### Scenario: A level unlocks when the previous one is completed
- **WHEN** evaluating a level
- **THEN** the game's first level is unlocked
- **AND** a later level is unlocked only if the immediately previous level has been played and
  completed

#### Scenario: Achievement keys map to fixed predicates
- **WHEN** recomputing achievements after an outcome
- **THEN** earned keys satisfy their fixed predicate (`first-play`, `first-reward`,
  `star-perfect`, `explorer`) and unknown keys never satisfy

### Requirement: Progress tab surfaces progression with loading/empty states
The system SHALL render the persisted progress in the Progress tab, showing a loading state until
hydration completes and structure even before the first play.

#### Scenario: Progress tab loads then shows totals
- **WHEN** the tab opens
- **THEN** it shows a loading state until persisted progress is hydrated
- **AND** then shows total XP, total stars, per-game best stars, achievements (earned vs locked),
  and per-skill practice

#### Scenario: No plays yet shows an empty message
- **WHEN** no session has been recorded
- **THEN** the tab renders the totals at zero with a message that progress appears after the first
  game

### Requirement: World tab consumes persisted collected rewards
The system SHALL replace the Stage 08 in-memory world store with the persisted progression store as
the single source of collected rewards.

#### Scenario: World placements reflect persisted rewards
- **WHEN** the World tab renders
- **THEN** item locked/unlocked state derives from the persisted `collectedRewardIds` via the Stage
  08 `buildWorldState` contract
- **AND** the former in-memory world store is gone