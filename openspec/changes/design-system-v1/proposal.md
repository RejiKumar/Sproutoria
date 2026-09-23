## Why

WonderSprout's screens (Stage 01–03) use ad-hoc, repeated green/grey hex constants with no shared visual vocabulary, so the design drifts as screens multiply. The Stage 04 roadmap (*04-design-system-v1*) requires a visual system — dark blue/purple atmosphere, colorful rounded cards, expressive characters, typography, motion, and responsive layouts — with reusable components establishing one visual language. Building it now gives every later stage (games, worlds, progression, dashboard) a stable, tested foundation and prevents per-screen style divergence.

## What Changes

- Add a **design-token layer** (`src/theme/`): base palette (deep blue/purple atmospheres, colorful accent set), semantic color roles (background/surface/primary/text/border/danger), spacing scale, radii, type scale, and motion presets — all typed and exported from a single facade.
- Add a **design-system component set** (`src/design-system/`): `Screen` (safe-area, dark-atmosphere, responsive max-width), `Text` (variants), `Button` (primary/secondary, loading, press feedback), `Card` (colorful rounded, optional press), and `AvatarBadge` (child avatar presentation). Components use Reanimated press feedback and the project's existing SafeArea/gesture foundations.
- **Restyle existing surfaces** to the new visual language and tokens: tabs layout and tint, Home/World/Play/Progress, `state-views`, parent home, sign-in, parent gate, and env banner. No behavior/route changes — presentation only.
- Keep the established product guardrails: zero new dependencies, no design-system scope bleeding into games/content/progression, Android-first rendering, no new environments, no backend/Firebase change.
- Add automated tests for tokens (semantic completeness/values) and the new components (render, variants, press callbacks); all existing suites stay green.

## Capabilities

### New Capabilities
- `design-tokens`: The typed visual vocabulary — colors (atmosphere + accents + semantic roles), spacing, radii, typography, and motion — that all surfaces consume instead of raw hex constants.
- `design-components`: The reusable presentation components (`Screen`, `Text`, `Button`, `Card`, `AvatarBadge`) that establish one visual language, with Android-first sizing and press motion.

### Modified Capabilities
- None. No main spec files exist yet (`openspec/specs/` is empty); this change introduces its own delta specs alongside `app-shell-navigation-v1` and earlier changes.

## Impact

- **New/modified source**: new `src/theme/` (tokens + facade + tests); new `src/design-system/` (Screen, Text, Button, Card, AvatarBadge + tests); restyled `app/(tabs)/*`, `app/parent.tsx`, `app/sign-in.tsx`, `src/components/{state-views,parent-gate,env-banner}.tsx`; no route or auth changes.
- **Dependencies**: none added (Reanimated, SafeAreaContext, gesture-handler already installed and used).
- **Environment**: no `.env`/Firebase changes.
- **Tests**: new suites under `src/theme/__tests__` and `src/design-system/__tests__`; existing suites must pass unmodified.
- **Documentation**: README updated with the Stage 04 design-system description and token/component usage.
- **Removals/avoidance**: no new fonts (system type scale), no new icon/asset pipeline, no character artwork (that is Stage 13 animation), no screen-specific "one-off" styling beyond the shared components, no design-system work built into gameplay/content (later stages).