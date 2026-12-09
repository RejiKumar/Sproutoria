## Purpose

Provides WonderSprout's reusable, token-driven animation primitives that respect the OS Reduce Motion
accessibility setting, so screens compose motion from small event-driven building blocks instead of
bespoke per-screen effects.

## ADDED Requirements

### Requirement: Token-driven motion primitives
The app SHALL expose a set of reusable animation primitives (entrance, pulse, pop, shake) whose
durations, scales, and easing come from the shared motion tokens in `src/theme/motion.ts`, and SHALL
trigger purely from props (an `active` flag and/or a changing `key`) so callers never manage worklets.

#### Scenario: Entrance plays once when mounted
- **WHEN** a screen mounts a primitive with `active` true and a starting transform
- **THEN** the child animates from the starting transform to its resting state once with token timing

#### Scenario: Primitive retriggers on a new key
- **WHEN** a caller passes a new `key` while `active` stays true
- **THEN** the primitive replays its animation for the new key instance

#### Scenario: Non-active render
- **WHEN** a primitive renders with `active` false
- **THEN** the child renders at its resting state with no animation and no queued worklets

### Requirement: Reduced Motion support
The app SHALL respect the OS Reduce Motion accessibility setting: when enabled, all primitives SHALL
render static resting states (no transformation, translation, shake, or continuous effects), and high-
motion features SHALL be skipped by default.

#### Scenario: Reduce Motion enabled
- **WHEN** the OS accessibility Reduce Motion setting is on
- **THEN** primitives render children at rest with no animation and celebration screens show a static
  summary instead of a burst

#### Scenario: Reduce Motion re-enabled at runtime
- **WHEN** the setting changes while an element is open
- **THEN** running or queued animation stops and the element snaps to its resting state