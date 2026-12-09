## Purpose

Defines the typed design vocabulary for WonderSprout — atmosphere and accent colors, semantic color roles, spacing, radii, typography, and motion — as the single source of truth every surface consumes instead of raw hex constants.

## ADDED Requirements

### Requirement: Design tokens are the single source of color and scale
The app SHALL provide a typed design-token layer exposing colors (ambient atmosphere, accent palette, and semantic roles such as background/surface/primary/text/border), spacing, radii, and typography, and surfaces SHALL reference tokens rather than hardcoded hex values.

#### Scenario: A surface consumes the dark atmosphere
- **WHEN** a screen composes its layout from the design tokens
- **THEN** it resolves its background/surface, accents, spacing, radii, and type from the token layer and no raw hex constants are required

#### Scenario: Token values are consistent and exported
- **WHEN** a consumer imports the token facade
- **THEN** color, spacing, radii, typography, and motion sets are fully populated and typed (no `undefined`/missing members)

### Requirement: Semantic color roles cover primary, danger, text, and borders
The token layer SHALL define semantic roles that map to the app's needs — a primary action color, a danger color, text-on-surface and text-inverse colors, and border colors — so components and screens stay consistent.

#### Scenario: Danger and primary roles resolve
- **WHEN** a component requests the primary or danger color
- **THEN** it receives the defined token values and can distinguish destructive actions from primary actions

### Requirement: Motion presets exist for press and transitions
The token layer SHALL expose motion presets (duration and easing) for press feedback and standard transitions, used consistently by design-system components.

#### Scenario: Components consume motion tokens
- **WHEN** an interactable component animates on press
- **THEN** it uses the shared motion presets rather than arbitrary durations

### Requirement: Android-first rendering with minimal assets
The design system SHALL favor light rendering: no new font downloads or bundled typeface for this stage, system-platform type scaling, and no animated asset pipeline beyond the installed Skia/Rive/Reanimated stack.

#### Scenario: Type uses the platform system family
- **WHEN** text renders
- **THEN** it uses the platform system font family with the token type scale, with no new font dependency introduced