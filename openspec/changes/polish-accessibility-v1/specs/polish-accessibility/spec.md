## Purpose

Stage 20 finishes the child-facing quality pass without new dependencies, network, or cost:
screen-reader announcements for game feedback and rewards, an inert env-gated haptics seam wired to
the same events, responsive breakpoint utilities adopted by the design-system `Screen`, and explicit
accessibility labels for the remaining unlabeled inputs/buttons. Motion is already reduce-motion
aware; real terminal vibration is deferred to the credentialed release behind the documented flag.

## ADDED Requirements

### Requirement: Announcement seam for screen readers
`announce(message, kind)` SHALL route to an injectable announcer (default
`AccessibilityInfo.announceForAccessibility`), with `setAnnouncerForTesting` for deterministic tests
and `feedbackAnnouncement(correct)` / `rewardAnnouncement(names)` as pure copy builders. `GameScreen`
SHALL announce correct/incorrect answers (keyed by the answer's question id) and, on session
completion, earned rewards.

#### Scenario: Correct answers are announced
- **WHEN** an answer is graded correct
- **THEN** the announce seam receives the success announcement

#### Scenario: Incorrect answers are announced
- **WHEN** an answer is graded incorrect
- **THEN** the announce seam receives the error announcement

#### Scenario: Earned rewards are announced at completion
- **WHEN** a session completes with one or more earned rewards
- **THEN** the announce seam receives a reward message naming the rewards

#### Scenario: No announcements fire without feedback
- **WHEN** no answer has been graded and no rewards were earned
- **THEN** the announce seam is never called

### Requirement: Inert, env-gated haptics seam
`HapticsService` SHALL expose notification/impact/selection calls. The active service SHALL be a
no-op unless `EXPO_PUBLIC_HAPTICS_ENABLED=true` (documented, default false; `expo-haptics` SHALL NOT
be added), and `setHapticsServiceForTesting`/`getHapticsService` SHALL provide the test seam.
`GameScreen` SHALL request success/error notifications on the same feedback transitions it announces,
and a success notification on completion with rewards.

#### Scenario: Haptics stay inert by default
- **WHEN** feedback or completion events fire without `EXPO_PUBLIC_HAPTICS_ENABLED=true`
- **THEN** every haptic call resolves without effect

#### Scenario: Haptics route to the injected service
- **WHEN** a service is injected and feedback fires
- **THEN** the notification method is called with the matching kind

### Requirement: Responsive breakpoints
`breakpointFor(width)` SHALL classify compact (<400), tablet (<768), and wide (≥768);
`responsiveValue(breakpoint, { default, at })` SHALL pick the per-breakpoint value or default;
`useBreakpoints()` SHALL expose the current breakpoint from `useWindowDimensions`. The design-system
`Screen` SHALL widen horizontal padding on tablet/wide breakpoints while keeping content capped and
centered.

#### Scenario: Breakpoints classify by width
- **WHEN** a width below 400, between 400 and 768, or at/above 768 is given
- **THEN** the matching compact/tablet/wide name is returned

#### Scenario: Values fall back per breakpoint
- **WHEN** a breakpoint has no listed value
- **THEN** the default value is returned

### Requirement: Accessibility labels for previously unlabeled controls
The game open-answer `TextInput`, the parent "Nickname" `TextInput`, and the `OfflineBanner` Retry
button SHALL carry explicit `accessibilityLabel`s.

#### Scenario: Inputs and retry are labeled
- **WHEN** a screen reader focuses the open-answer input, the nickname input, or the offline retry
  button
- **THEN** it reads the explicit label

## MODIFIED Requirements

### Requirement: Screen content layout (was) fixed padding
`Screen` SHALL continue to fill the background, apply safe-area insets, and cap/center content
width at `spacing.maxWidth`; padding SHALL additionally widen from `spacing.lg` to `spacing.xl` at
tablet and wide breakpoints. Behavior on existing small-screen tests SHALL be unchanged.

#### Scenario: Existing screen guarantees hold
- **WHEN** `Screen` renders in the existing test environment
- **THEN** children, background, insets, and the max-width cap are unchanged

## Design Constraints

- Zero new runtime or build dependencies; zero network; zero cost. No future-stage features: real
  device audio/haptics and onboarding ownership stay out of scope.
- Announcements and haptics fire only on genuine feedback/completion transitions so reduce-motion
  and accessibility never conflict.
- All new modules are fully unit-testable via injected seams; default paths are no-ops.