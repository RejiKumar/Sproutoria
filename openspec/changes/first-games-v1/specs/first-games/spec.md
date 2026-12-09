## Purpose

Defines the first authored games: five data-driven seed games (Monster Count, Pattern Builder,
Memory Garden, Word Adventure, Science Lab) playable through the Stage 06 engine and generic play
screen, with stable, non-giveaway option display ordering.

## ADDED Requirements

### Requirement: Five seed games are playable through the engine
The system SHALL ship five games — `monster-count`, `pattern-builder`, `memory-garden`,
`word-adventure`, `science-lab` — authored as content-pack data (no per-game code) and SHALL play
each start→complete through the generic session lifecycle and screen.

#### Scenario: The pack carries exactly the five games with their skills
- **WHEN** the bundled content pack is loaded
- **THEN** it contains `monster-count` (numeracy), `pattern-builder` (logic + creativity),
  `memory-garden` (logic), `word-adventure` (reading), `science-lab` (science)
- **AND** every game has at least one level, and every level at least one question

#### Scenario: Each game completes through the engine
- **WHEN** a child answers every question of a game's level correctly
- **THEN** the session transitions to `complete`
- **AND** the result reflects full score and 100% accuracy with the level's declared rewards resolved

#### Scenario: The seed pack passes validation
- **WHEN** `validateContentPack` runs on the bundled pack
- **THEN** it returns `ok: true` with no errors (`meta.version` bumped to `0.1.0`,
  `packName: wondersprout-seed-v1`)

### Requirement: Option display order is deterministic and non-giveaway
The system SHALL present a non-open question's options in a deterministic, seed-stable order that is
not the content-model order, so the correct answer (`options[0]` in data) is not visually pinned
first, while rule evaluation still reads the content-model options.

#### Scenario: Display order is stable per question but permuted
- **WHEN** `displayOptions` is called for a question with the same index twice
- **THEN** the same order is returned both times
- **AND** with a different index the order changes (for questions with ≥3 options)

#### Scenario: Display order preserves the option set and rule contract
- **WHEN** `displayOptions` is called for a non-open question
- **THEN** the returned list contains exactly the question's options (no additions or removals)
- **AND** `evaluateAnswer` against the content-model `options` behaves exactly as before

#### Scenario: Degenerate sets render unchanged
- **WHEN** a question has fewer than two options or `kind === 'open'`
- **THEN** `displayOptions` returns the options unchanged

### Requirement: Seed-game automated tests
The system SHALL provide automated tests covering each game's play-through, incorrect-answer
scoring impact, reward resolution, and display-order determinism.

#### Scenario: Play-through and scoring are covered
- **WHEN** the seed-games suite plays a level fully correct and partially correct
- **THEN** full play yields complete state with full score/accuracy
- **AND** an incorrect answer lowers the score and accuracy without breaking the session