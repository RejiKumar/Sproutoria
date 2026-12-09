## Purpose

Adventures run through a new engine that **wraps** the existing `GameEngine`. The game engine's
mechanics and its answer-evaluation contract are the most tested code in the repository, so an adventure
is specified as a state machine over `startSession`, `submitAnswer`, and `done` rather than as a
reimplementation of play.

## ADDED Requirements

### Requirement: The AdventureEngine delegates to the existing game engine

The adventure engine SHALL NOT reimplement question evaluation. Each challenge stage SHALL delegate
answer handling to the existing game engine's session mechanics, and the answer-evaluation contract
SHALL remain the game engine's, including the current rule that the correct answer is read from option
ordering.

#### Scenario: Stage answers are evaluated by the game engine
- **WHEN** a child submits an answer inside an adventure stage
- **THEN** the outcome is produced by the existing game engine's evaluation and not by adventure-specific logic

#### Scenario: Game mechanics are reused as stages
- **WHEN** an adventure stage references a game
- **THEN** the stage plays that game's mechanics unchanged

### Requirement: An adventure is a deterministic state machine

The adventure runner SHALL be a pure reducer over an explicit state: `start`, `stage-start`,
`awaiting-answers`, `stage-complete`, and either the next stage or the finale, ending in `complete`. For
identical inputs and identical submitted answers it SHALL produce identical state transitions. It SHALL
SHALL not perform network calls, and it SHALL not read wall-clock time as part of its transition rules.

#### Scenario: Transitions are deterministic
- **WHEN** the same starting state and the same answer sequence are provided
- **THEN** the runner produces the same sequence of states

#### Scenario: Stages advance in authored order
- **WHEN** a stage is completed
- **THEN** the runner moves to the next authored stage, or to the finale when the last stage completes

#### Scenario: The finale completes the adventure
- **WHEN** the final stage or the authored finale completes
- **THEN** the runner reports the adventure complete with its declared rewards and world change

### Requirement: Stage completion feeds the existing progression path

Completing a stage SHALL produce a session outcome that the existing progression pipeline persists
through its idempotent path, including the stable session id and the duplicate-session guard. A repeated
submission of the same session id SHALL NOT grant rewards twice.

#### Scenario: Outcomes persist through the existing pipeline
- **WHEN** an adventure stage completes
- **THEN** its outcome is handed to the existing progression computation rather than a parallel writer

#### Scenario: Replayed sessions are idempotent
- **WHEN** an outcome with an already-completed session id is submitted
- **THEN** no additional reward, unlock, or XP is granted

### Requirement: Interruption is resumable or explicitly abandoned

A runner interrupted mid-adventure SHALL either resume from persisted state or present an explicit
restart, and SHALL NOT leave a stage that silently reports completion.

#### Scenario: Resume after interruption
- **WHEN** an adventure is interrupted and later reopened with persisted progression present
- **THEN** the child is offered to continue from the unfinished stage or to start the adventure again

#### Scenario: No silent completion
- **WHEN** an adventure is abandoned before its finale
- **THEN** the adventure is not reported complete and its completion rewards are not granted
