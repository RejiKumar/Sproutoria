## Purpose

Sproutoria's entry surface is the living world, so the requirement that previously tied the selected
world to a separate World tab is retargeted at the world-as-home surface, and the child profile is
presented through ME.

## MODIFIED Requirements

### Requirement: Selected world drives the World tab

The world surface that serves as the child's home SHALL be driven by the child's selected world and by
persisted progression through the shared world-state builder. It SHALL derive its locations, their
development, and the child's next suggested activity from the content pack and persisted progression, and
SHALL NOT maintain its own in-memory world state.

#### Scenario: The selected world determines the rendered locations
- **WHEN** a child has a selected world
- **THEN** the world surface renders the locations belonging to that world

#### Scenario: Progression changes the surface
- **WHEN** the child's persisted progression changes
- **THEN** the locations' development and the suggested next activity change accordingly

#### Scenario: A next activity is always derivable
- **WHEN** the world surface renders for an active child
- **THEN** it presents one unambiguous next activity derived from progression

### Requirement: Child profile presentation

The child profile SHALL be presented in the ME destination using the active child's persisted identity
and preferences, SHALL include the child's authored creations, and SHALL render a deliberate empty state
when no child is active. The profile SHALL NOT present monetization, purchase, or upgrade prompts.

#### Scenario: ME reflects the active child
- **WHEN** a child is active
- **THEN** the ME destination shows that child's avatar, nickname, mastery summary, and creations

#### Scenario: ME with no active child
- **WHEN** no child profile is active
- **THEN** the ME destination renders an explicit prompt to choose or add a child

#### Scenario: ME shows no purchase surface
- **WHEN** the ME destination renders
- **THEN** no purchase, upgrade, or monetization prompt is presented to the child
