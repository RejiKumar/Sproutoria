## Purpose

Turns existing game and world events into animated acknowledgment — a session-completion celebration,
correct/incorrect answer feedback, and a reward-pop when a world item unlocks — fully data-driven and
never per-question.

## ADDED Requirements

### Requirement: Session-completion celebration
When a session reaches the complete state with at least one rewarded item, the app SHALL show a
celebration overlay exactly once per completion that presents the earned stars/score, the rewarded
item names, and a confetti-like burst driven by animation primitives.

#### Scenario: Celebration on completion with rewards
- **WHEN** `session.state` becomes `complete` and `session.rewarded` is non-empty
- **THEN** a celebration overlay appears once with rewarded names and a burst, and is dismissible to
  return to the resting completion summary

#### Scenario: Completion without rewards
- **WHEN** `session.state` becomes `complete` and no rewards were earned
- **THEN** the static completion summary renders with no burst and no celebration overlay

#### Scenario: Celebration retrigger on replay
- **WHEN** the child "plays again" and completes a new session
- **THEN** a fresh celebration runs for the new result (the previous overlay instance is not reused)

### Requirement: Answer feedback states
The game question flow SHALL give immediate animated feedback after an answer is submitted: a correct
answer triggers a confirm-style pulse on the feedback element plus a success label, and an incorrect
answer triggers an error-style shake plus a "not quite" label, using the shared primitives and tokens.
Feedback SHALL be event-driven from the existing submission result — no per-question animation logic.

#### Scenario: Correct answer feedback
- **WHEN** a submitted answer is evaluated as correct
- **THEN** the feedback element pulses with a confirm animation tokenized for success and shows the
  success label

#### Scenario: Incorrect answer feedback
- **WHEN** a submitted answer is evaluated as incorrect
- **THEN** the feedback element shakes with an error animation tokenized for failure and shows the
  "not quite" label

### Requirement: World-item unlock reward pop
When a new world item becomes unlocked in the active child's world state, the app SHALL play a short
reward pop on that tile so the unlock is acknowledged on device.

#### Scenario: Unlocked tile pops
- **WHEN** the world state changes so a previously locked item is now unlocked
- **THEN** that tile plays one short pop animation and otherwise renders normally

#### Scenario: No pop for already-unlocked tiles
- **WHEN** the world tab first renders with items already unlocked
- **THEN** no pop animation plays for tiles that were unlocked before the current view session