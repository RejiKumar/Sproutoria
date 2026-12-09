## Purpose

In Sproutoria a reward is visible as a change to the child's world rather than as a counter on a bar.
This change keeps the existing deterministic, idempotent, offline reward model and adds the requirement
that a granted reward produces an observable world consequence, and that no surface shows a stale total.

## MODIFIED Requirements

### Requirement: Collected rewards are persisted and drive the world

A completed session's rewards SHALL be persisted on-device before they are shown, SHALL be idempotent by
session id so a replay grants nothing extra, and SHALL drive the world surface. A reward SHALL resolve to
a world consequence through authored data, and every surface that displays a reward total SHALL read it
through the shared progression resource selector so no surface can show a stale or independently
computed total. The production reward provider SHALL remain disabled and no reward SHALL be shown as a
purchase.

#### Scenario: Rewards persist before display
- **WHEN** a session completes and grants rewards
- **THEN** the rewards are persisted and the world reflects them

#### Scenario: Replay grants nothing extra
- **WHEN** the same session id is submitted again
- **THEN** no additional reward is recorded

#### Scenario: Every surface agrees
- **WHEN** two surfaces show the same child's reward total
- **THEN** both values come from the shared selector and are equal

#### Scenario: A reward has a visible world consequence
- **WHEN** a child earns an authored reward
- **THEN** the world surface shows a change attributable to that reward

#### Scenario: Rewards are not purchases
- **WHEN** a reward is granted
- **THEN** it is presented as earned progress and never as a purchase, upgrade, or entitlement
