## Purpose

Makes reward values correct, atomic, and impossible to double-count: one progression source of truth
(persisted SQLite + the reactive store) feeding World and Progress through a single pure resource
function, with every completed session awarded exactly once per stable session id.

## ADDED Requirements

### Requirement: One progression source of truth feeds World and Progress

World and Progress SHALL observe the same persisted progression state through the same pure resource
function, and SHALL NOT maintain independent or screen-local reward counters. No screen may derive a
displayed reward value from anything other than that function.

#### Scenario: Both screens agree after a completed level

- **WHEN** a level completes
- **THEN** the stars, points, diamonds, and gifts shown by World and by Progress come from the same
  computed values

#### Scenario: No screen-local counters

- **WHEN** the World and Progress implementations are inspected
- **THEN** neither holds local reward state; both read the shared progression state

### Requirement: Reward values come from the existing content and rules

Stars SHALL keep the existing accuracy bands, points SHALL keep the existing XP formula, and currency
rewards SHALL be surfaced as diamonds using the content pack's reward definitions (with an optional
per-reward `value`, defaulting to 1). Gifts SHALL be derived from collected collectible rewards that no
placed world item consumes. No screen may invent a reward value.

#### Scenario: Existing star bands are preserved

- **WHEN** a completed level has 90% accuracy
- **THEN** it awards 3 stars, as before this change

#### Scenario: The existing XP formula is preserved

- **WHEN** a level completes with a known score, correct count, and reward count
- **THEN** the awarded points equal the documented formula

#### Scenario: Currency rewards surface as diamonds

- **WHEN** a completed level grants a reward whose content kind is `currency`
- **THEN** the diamond total increases by that reward's value

#### Scenario: Collected rewards surface as gifts

- **WHEN** a completed level grants a collectible reward
- **THEN** the gift total increases until that reward is consumed by a placed world item

### Requirement: Reward updates are atomic and consistent

A completed session's award SHALL update the progression state in one operation, persisting the
progression blob, the session row, and the sync outbox entries together. Screens SHALL never show a
partially applied award.

#### Scenario: The award is written once, atomically

- **WHEN** a session completes
- **THEN** the progression state, the persisted session row, and the sync enqueue are produced from a
  single next-state computation

#### Scenario: Points are visible for a correct answer

- **WHEN** a child answers a question correctly during a session
- **THEN** the points attributable to that answer are shown immediately from the session, and are
  included in the single completion award

### Requirement: Reward operations are idempotent

A completed session SHALL be awarded at most once, keyed by a stable session id persisted with the
progression. Re-render, navigation, app restart, offline replay, sync retry, and a duplicate mutation
SHALL NOT add points, stars, diamonds, gifts, plays, or collected rewards twice.

#### Scenario: Recording the same session twice is a no-op

- **WHEN** the same completed session is recorded twice
- **THEN** totals and per-level counters are unchanged after the second call

#### Scenario: Restart does not re-award

- **WHEN** the app restarts and hydration replays persisted progression
- **THEN** no reward is granted a second time

#### Scenario: Offline replay does not duplicate

- **WHEN** an offline-completed session syncs later
- **THEN** the reward appears exactly once

### Requirement: Rewards persist across navigation and restart

Reward values SHALL be written to local SQLite before the store is updated, hydrated on startup, and
retained when screens are left and re-entered.

#### Scenario: Values persist after navigating away and back

- **WHEN** a level completes, the child leaves the screen, and returns
- **THEN** the same values are shown

#### Scenario: Values persist after a restart

- **WHEN** the app is restarted after a completed level
- **THEN** stars, points, diamonds, and gifts are unchanged from before the restart

#### Scenario: Rows written before the new fields existed still hydrate

- **WHEN** a persisted progression row predates the rewarded-unlock and session-id fields
- **THEN** hydration normalises it instead of crashing or losing totals
