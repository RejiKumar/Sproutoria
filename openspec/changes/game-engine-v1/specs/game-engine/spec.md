## Purpose

Defines the reusable, data-driven gameplay core that lets any authored `GameDefinition` in the
content pack be played through a generic runtime and a single generic screen — no per-game UI or
embedded logic — with declarative session lifecycle, rules, scoring, timing, and rewards.

## ADDED Requirements

### Requirement: Generic data-driven rendering
The system SHALL render and play any valid `GameDefinition` from the content pack through a single
generic screen and runtime, without a dedicated screen per game kind.

#### Scenario: A generic game renders without a dedicated screen
- **WHEN** the app opens the play route for a `GameDefinition` whose `kind` is one of the known
  game kinds
- **THEN** the session initializes from the game's levels and questions and the generic screen
  renders the current question
- **AND** no per-game-kind screen is required

#### Scenario: Malformed pack cannot reach the engine
- **WHEN** the content pack fails `validateContentPack`
- **THEN** the engine refuses to start a session
- **AND** the invalid entity is reported through the typed validation errors rather than crashing

### Requirement: Session lifecycle
The system SHALL provide a play session lifecycle with `idle`, `active`, and `complete` states,
driven by a chosen game and level from the content pack.

#### Scenario: Session starts from a level
- **WHEN** a session is created for a game and level that exist in the pack
- **THEN** the session is `active`, the first question of the level is presented, and elapsed
  timing starts

#### Scenario: Session completes when all questions are answered
- **WHEN** the child answers the final question of the level
- **THEN** the session transitions to `complete`
- **AND** the engine emits a session result containing the score and accuracy for the level

### Requirement: Question answering and rules
The system SHALL accept answers for the current question and evaluate them per the question kind
using the defined options, without embedding per-question logic in the screen.

#### Scenario: Correct answer advances the session
- **WHEN** the child submits an answer that matches the question's expected response
- **THEN** the answer is recorded as correct and the session advances to the next question

#### Scenario: Incorrect answer is recorded without crashing
- **WHEN** the child submits an answer that does not match the expected response
- **THEN** the answer is recorded as incorrect, the session continues, and the error does not
  terminate the session

#### Scenario: Pick-one requires at least two options
- **WHEN** a `pick-one` question has fewer than two options in the pack
- **THEN** the pack is invalid per the content model (`validateContentPack`) and no session is
  started for it

### Requirement: Scoring
The system SHALL compute a base score for a completed level from correctness and timing, and SHALL
report the score to the caller without persisting it.

#### Scenario: Score reflects correct answers
- **WHEN** a session completes
- **THEN** the result includes a numeric score that increases with the number of correct answers
- **AND** the result includes an accuracy percentage

#### Scenario: No persistence of session results
- **WHEN** a session completes
- **THEN** the result is delivered to the calling component only
- **AND** nothing is written to a network or local store (progression is a later stage)

### Requirement: Timing
The system SHALL track elapsed and remaining time per question and SHALL flag a question as
overtime when the limit is exceeded, keeping the session non-total: presenting the answer verdict
and advancing.

#### Scenario: Elapsed time is tracked per question
- **WHEN** a question is presented
- **THEN** the engine records when the question started and can report the current elapsed and
  remaining time

#### Scenario: Overtime is flagged non-totally
- **WHEN** the time limit for a question is exceeded
- **THEN** the question is marked overtime, the child can still submit an answer, and the session
  continues

### Requirement: Reward resolution
The system SHALL resolve declared rewards (collectible, badge, currency) from the content pack for
a completed level and SHALL return them with the session result without persisting them.

#### Scenario: Rewards are resolved but not persisted
- **WHEN** a level completes and declares rewards
- **THEN** the result includes the resolved reward ids/kinds
- **AND** the rewards are not written to any store (reward persistence is progression scope)

#### Scenario: Undeclared rewards resolve to none
- **WHEN** a level completes and declares no rewards
- **THEN** the result includes an empty reward list

### Requirement: Loading, empty, error, and retry states
The system SHALL present distinct loading, empty, error, and retry states around session setup.

#### Scenario: Missing game shows empty state
- **WHEN** the play route is opened for a game id that is not in the content pack
- **THEN** the generic screen shows an empty state and no session object is created

#### Scenario: Session setup failure shows error and retry
- **WHEN** the content pack fails to load or validate before the session starts
- **THEN** the generic screen shows an error state with a retry action that reloads the content pack