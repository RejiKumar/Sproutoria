## Purpose

Fixes the World menu's two defects: game names are truncated to one line in a narrow slot, and only a
single game is treated as the "current" one, so exactly one node says "Play Now" regardless of progress.
The World menu must show readable names, each game's current level, and a consistent primary action
per game derived from progression and content.

## ADDED Requirements

### Requirement: Game names are fully readable in the World menu

A game name SHALL render its full text. Truncation with an ellipsis SHALL NOT be used for the game
name in the World menu, and the label area SHALL be wide enough for the existing game names.

#### Scenario: A long game name is shown in full

- **WHEN** the World menu renders a game whose name needs more than one line
- **THEN** the name wraps and every character is visible

#### Scenario: Short names are unchanged

- **WHEN** a game name is short
- **THEN** it renders on a single line exactly as before

### Requirement: Every game has a current level derived from progression

For each game, the World menu SHALL derive the recommended level from the content pack and the child's
progression — the first level that is not yet played, or the last level played — and SHALL show that
level together with its access state.

#### Scenario: A new child sees level 1 for every game

- **WHEN** a child with no progression opens World
- **THEN** every game offers its level 1

#### Scenario: Progress advances the shown level

- **WHEN** a child has played through level 3 of a game
- **THEN** that game offers level 4

#### Scenario: A fully played game is reported as complete

- **WHEN** a child has played the last level of a game
- **THEN** the game shows as complete rather than offering a non-existent level

### Requirement: Each game node has a consistent primary action

Every game node SHALL show one primary action, derived from that game's own access state — play the
current level when it is accessible, offer the reward unlock when it is gated, and show a locked state
otherwise. "Play Now" SHALL be defined as the primary action for the current accessible level and SHALL
NOT be limited to one hardcoded game.

#### Scenario: More than one game offers a play action

- **WHEN** a child has no progression and two or more games are accessible
- **THEN** each of those games shows its own play action

#### Scenario: A gated level offers the reward unlock

- **WHEN** a game's current level is gated
- **THEN** the node's primary action is the reward unlock for that specific level

#### Scenario: A locked level shows a locked state

- **WHEN** a game's current level is locked by normal progression
- **THEN** the node shows a locked state and no play or unlock action

### Requirement: The World menu action starts the level it advertises

Selecting a game node SHALL start the specific level that the node's action advertised, including when
that level is not the first in the game.

#### Scenario: The advertised level is the one that starts

- **WHEN** a child selects a game showing level 4
- **THEN** the session that starts is level 4

#### Scenario: The default level remains the first when unspecified

- **WHEN** a play request specifies no level
- **THEN** the first accessible level is used, as before this change

### Requirement: World resource values come from progression

The World resource bar SHALL show reward totals computed from the shared progression state and content
definitions — points labelled as points, stars from the star rule, diamonds from currency rewards, and
gifts from collected collectible rewards — and SHALL NOT label XP as gems or derive gifts from world
item placement.

#### Scenario: Points are labelled correctly

- **WHEN** the World bar shows the experience total
- **THEN** it is labelled as points, not gems or diamonds

#### Scenario: Resource values react to a completed level

- **WHEN** a level completes and the child returns to World
- **THEN** the stars, points, diamonds, and gifts shown are updated

#### Scenario: Gifts are not derived from placement

- **WHEN** no world item has been placed but rewards have been collected
- **THEN** the gift count reflects collected collectible rewards
