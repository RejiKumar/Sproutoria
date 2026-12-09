## Context

The app currently hardcodes green/grey hex values directly in `src/components/*`, `app/(tabs)/*`, `app/parent.tsx`, and `app/sign-in.tsx` (e.g. `#3FA66B`, `#C7D1CB`, `#EFFAF2`), with a light splash background and no shared palette. Stage 03 delivered the navigation shell and reusable state views on top of that ad-hoc styling. The Stage 04 roadmap establishes a cohesive visual system — dark blue/purple atmosphere, colorful rounded cards, expressive characters, typography, motion, responsive layouts. The stack already includes Reanimated (4.5.1), SafeAreaContext, and gesture-handler; no new dependencies should be added. See proposal.md for motivation; the delta specs (`design-tokens`, `design-components`) define the required behavior.

## Goals / Non-Goals

**Goals:**
- A single typed token layer (`src/theme/`) covering palette, semantic colors, spacing, radii, typography, and motion — the only place surface values are defined.
- A reusable component set (`src/design-system/`) — `Screen`, `Text`, `Button`, `Card`, `AvatarBadge` — consumed by the shell, with Reanimated press feedback and system typography.
- Restyle all existing visible surfaces (Home/World/Play/Progress, parent, sign-in, state-views, parent gate, env banner, tab bar) to the tokens/components with zero behavior or route changes.
- Tests for tokens (integrity + semantic values) and components (render, variants, press, loading-disable), keeping every existing suite green.

**Non-Goals:**
- No character artwork, sprites, or animated character pipeline (Stage 13 owns animation/characters).
- No custom font files or font download; system-platform type scaling only (Android-first).
- No icon library or new asset pipeline; emoji-based presentation as today.
- No design token/component work embedded in gameplay, content, worlds, or progression (later stages consume them).
- No new dependencies, no backend/Firebase/env changes.

## Decisions

### 1. Token layer lives in `src/theme/` behind a single facade
Files: `palette.ts` (raw colors), `colors.ts` (semantic roles referencing the palette), `accent.ts` (deterministic accent picker for avatars/cards), `spacing.ts`, `radii.ts`, `typography.ts`, `motion.ts`, then `src/theme/index.ts` exporting a `theme` object and typed subsets. All files are pure data + types, trivially unit-testable.
- Rationale: one import path for every surface, mirrors the `@/data`, `@/auth`, `@/parents` facade convention, and keeps raw values out of components.
- Alternative: individual per-component style files (rejected: exactly the drift Stage 04 exists to remove); CSS-like `StyleSheet` theme object (rejected: RN StyleSheet can't hold functions/can't type per-variant as cleanly).

### 2. Dark atmosphere palette + semantic color roles
Palette anchors: deep indigo/plum atmospheres (`night #17113B`, `atmosphere #221A52`, `surface #2C2361`), playful accents (brand green `#3FA66B`, sky `#5EA8FF`, sun `#FFC24B`, berry `#FF7A90`, grape `#A78BFA`, leaf `#58C98D`, all in `#FFFFFF`-removable white notes), text (`#F4F1FF` on dark, `#B8B1D9` muted), danger `#FF6B6B`, borders `#4A4177`. Semantic roles mirror these: `background`, `backgroundAlt`, `surface`, `surfaceMuted`, `primary`, `accent` variants, `text`, `textMuted`, `textInverse`, `textOnBrand`, `border`, `danger`, `onDanger`.
- Rationale: a small, intentional palette (approx 15 colors) keeps the reference's dark-immersive feel while remaining Android-amplitude-friendly and high-contrast (text `#F4F1FF` on `#17113B` ≈ 16:1). `textOnBrand`/`textInverse` resolve to `night` so dark labels sit on the bright brand green at ≈5.8:1.
- Alternative: AI-picked gradient soup or a huge MUI-style ramp (rejected: performance + brand noise on mobile; gradients limited to a reusable `Screen` background so cost stays contained).

### 3. `Screen` provides atmosphere, safe area, and a responsive cap
`Screen` renders a solid `background` View (matching the app.json splash/dark trade), applies safe-area insets, centers content, and caps content width at `spacing.maxWidth` (720) for tablets/wide viewports. Shell screens and parent/sign-in wrap their content in `Screen`, replacing per-screen style containers.
- Rationale: single place for atmosphere + safe area + responsive behavior; matches "responsive layouts" and Android-first.
- Alternative: safe-area hook per screen (rejected: the point of a design system is to centralize this).

### 4. Presentational components with Reanimated press feedback
`Button` (primary/secondary, loading→ActivityIndicator+disabled, disabled state) and `Card` (colorful rounded, optional `onPress`) use a small shared `PressedScale` wrapper built on Reanimated `useSharedValue`/`withTiming` reading `motion.press` tokens. `Text` maps named variants to `typography` tokens. `AvatarBadge` renders the avatar emoji (from the existing `sprout-*` id → emoji mapping) on a deterministic accent badge at a given size.
- Rationale: motion via the already-installed Reanimated with no new deps; emoji avatars keep the lightweight asset posture.
- Alternative: Static `Pressable` without animation or Animated API (rejected: Animated is legacy; no feedback fails the "motion" requirement).

### 5. Restyle without behavior changes (presentation-only refactor)
Rework `state-views.tsx`, `parent-gate.tsx`, `env-banner.tsx`, tabs layout/colors, Home/World/Play/Progress, parent home, and sign-in to consume tokens/components. All test-anchored strings ("Loading…", "This area is for parents.", "Welcome, {name}!", "Retry", etc.) are preserved so existing tests remain valid.
- Rationale: regression-safe application of the visual system to the actual shell.
- Alternative: leaving old screens green (rejected: no single visual language).

### 6. Danger/error roles stay legible on both light and dark surfaces
`colors.danger` (`#FF6B6B`) is chosen for contrast on dark (≈6.4:1 on `background`, ≈5.0:1 on `surface`), with `onDanger` (`night`) for labels on danger fills. Error text in `state-views`/forms uses `textMuted`/`danger` with adequate ratios. No color is defined that fails WCAG AA against its expected background (enforced by the token tests).
- Rationale: safety/privacy parent surfaces and error states remain readable; "Android-first performance" balanced with accessibility.

## Risks / Trade-offs

- **Restyling many screens risks visual regression while tests only anchor text** → presentation changes are isolated to token/component references; a full manual device pass is documented as a post-commit note; screenshots are out of scope for CI.
- **Reanimated press feedback inside jest** → `jest.setup.js` mocks `react-native-worklets` (its shipped jest mock) and calls `require('react-native-reanimated').setUpTests()`, so `PressedScale` renders and press/disabling behavior is assertable; tests assert handler/loading behavior, not animation frames.
- **Dark-on-dark readability** → text tokens are high-contrast by construction and validated by the token tests; danger chosen for dark surfaces.
- **166ms-per-release nostalgia: gradients on every screen** → `Screen` uses a solid `background` surface (matches the updated `app.json` splash background `#17113B`) to keep cost and perf contained; a gradient can be introduced later inside `Screen` alone if it stays a single, conservative draw.

## Migration Plan

All changes are presentation-only across the running app; no data, env, or route migration. Rollback = revert the `src/theme/` + `src/design-system/` additions and the restyle commits; screens return to inline styles.

## Open Questions

- None closed. (Whether `Screen` uses a subtle linear gradient or solid atmosphere was resolved as solid for Stage 04 to contain draw cost; a gradient can layer in later without spec change.)