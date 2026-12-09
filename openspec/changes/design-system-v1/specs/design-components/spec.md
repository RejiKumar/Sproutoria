## Purpose

Provides the reusable, tested presentation components (Screen, Text, Button, Card, AvatarBadge) that establish one cohesive visual language across WonderSprout surfaces.

## ADDED Requirements

### Requirement: Reusable Screen with safe-area and responsive cap
The design system SHALL provide a `Screen` component that applies the dark atmosphere, respects safe-area insets, and constrains content width for large screens so layouts stay balanced on phones and tablets.

#### Scenario: Screen renders with atmosphere and safe area
- **WHEN** a surface renders inside `Screen`
- **THEN** the dark atmosphere background is applied and content respects the device safe-area insets

#### Scenario: Content is width-capped on large screens
- **WHEN** `Screen` renders on a wide viewport
- **THEN** content is centered and capped to a readable maximum width instead of stretching edge-to-edge

### Requirement: Text variants
The design system SHALL provide a `Text` component with named variants (title, heading, body, caption, label) mapped to the token type scale.

#### Scenario: Text renders a variant
- **WHEN** a surface renders `Text` with a variant
- **THEN** the token type scale is applied for that variant

### Requirement: Button with variants and loading
The design system SHALL provide a `Button` component supporting primary and secondary variants, a loading state, disabled state, and a press handler, with pressed-state feedback via the shared motion presets.

#### Scenario: Primary button triggers its handler
- **WHEN** an enabled primary button is pressed
- **THEN** the press handler is invoked and pressed feedback runs

#### Scenario: Button shows loading and disables interaction
- **WHEN** a button is in the loading state
- **THEN** it renders a loading indicator, disables further presses, and remains visible

### Requirement: Card
The design system SHALL provide a `Card` component with the colorful rounded style, optional press interaction with feedback, and consistent radius/token colors.

#### Scenario: Static card renders with color and radius
- **WHEN** a static card renders
- **THEN** the token surface color, rounded corners, and shadow/tint are applied

#### Scenario: Pressable card fires its handler
- **WHEN** a pressable card is pressed
- **THEN** the press handler runs and pressed feedback animates

### Requirement: AvatarBadge
The design system SHALL provide an `AvatarBadge` that presents a child's avatar emoji on a colorful, rounded badge at a given size, without exposing any data beyond the avatar id.

#### Scenario: Avatar badge renders a child avatar
- **WHEN** an `AvatarBadge` renders with an avatar id and size
- **THEN** the emoji shows on a colorful rounded badge at that size

### Requirement: No gameplay/content styling leaks
Design-system components SHALL be presentational only and SHALL NOT encode gameplay, content-model, or progression behavior.

#### Scenario: Components are behavior-neutral
- **WHEN** a design-system component is used
- **THEN** it renders and animates purely presentational output with no game/progression/content logic