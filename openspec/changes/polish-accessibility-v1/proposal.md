# Proposal: polish-accessibility-v1

## Why

Stage 20 owns the final child-facing quality pass: accessibility, haptics, responsive layout, and
sensory polish. Motion is already reduce-motion aware (`src/motion` consumes `useReduceMotion`), and
TabScreen/Tabs already carry labels, so the remaining honest improvements that are implementable and
testable in this environment are: screen-reader announcements for game feedback and rewards,
camouflaged haptic feedback (inert without the `expo-haptics` native module, which is NOT installed),
a responsive breakpoint utility wired into the design-system `Screen`, and a11y label enrichment for
inputs and buttons. Terminal vibration stays behind the same inert-seam + env-flag pattern as Stages
16–19 (`EXPO_PUBLIC_HAPTICS_ENABLED=false`); the real native module joins a credentialed release.

## What Changes

- **Screen-reader announcements** (`src/a11y/announce.ts`): `announce(message, kind)` with an
  injectable announcer seam (`setAnnouncerForTesting`), defaulting to
  `AccessibilityInfo.announceForAccessibility`. Wired into `GameScreen` so correct/incorrect answers
  and earned rewards are spoken, plus pure `feedbackAnnouncement(correct)` / `rewardAnnouncement(names)`
  copy builders.
- **Inert haptics seam** (`src/haptics/service.ts`): `HapticsService` interface with
  `NoopHapticsService`, `createHapticsService()` keyed from `EXPO_PUBLIC_HAPTICS_ENABLED`
  (default false, documented; `expo-haptics` deliberately NOT added), and
  `setHapticsServiceForTesting`/`getHapticsService`. Wired so correct answers trigger a success
  notification, incorrect answers an error notification, and completion a success.
- **Responsive breakpoints** (`src/theme/responsive.ts`): pure `breakpointFor(width)`
  (compact <400, tablet <768, else wide), `responsiveValue(breakpoint, { default, at })`, and
  `useBreakpoints()` via `useWindowDimensions`. `Screen` now widens horizontal padding on
  tablet/wide breakpoints (content is already capped/centered).
- **A11y label enrichment**: `accessibilityLabel` on the game open-answer `TextInput`, the parent
  "Nickname" `TextInput`, and the `OfflineBanner` Retry button.
- **Docs/config**: `.env.example` documents `EXPO_PUBLIC_HAPTICS_ENABLED=false`; README gains a
  Stage 20 section; OpenSpec artifacts + acceptance evidence.

## Capabilities

### New Capabilities

- `a11y`: screen-reader announcement seam + copy builders, wired into game feedback/rewards.
- `haptics`: inert universal haptic seam (env-gated, native module deferred), wired to the same
  feedback events that already announce.

### Modified Capabilities

- `theme`: responsive breakpoint helpers (`breakpointFor`, `responsiveValue`, `useBreakpoints`) and
  breakpoint-aware `Screen` padding.

## Impact

- **New source**: `src/a11y/` (announce + tests), `src/haptics/` (service + tests),
  `src/theme/responsive.ts` (+ tests).
- **Modified source**: `src/components/GameScreen.tsx` (announce + haptics on feedback & reward,
  input label), `src/design-system/Screen.tsx` (responsive padding), `src/components/OfflineBanner.tsx`
  (Retry label), `app/parent.tsx` (Nickname label), `.env.example`, `README.md`.
- **APIs**: `GameScreen` props unchanged; new seams are additive and inert by default.
- **Dependencies**: none added — `expo-haptics` is intentionally deferred (no native module, no
  credentialed-release dependency).
- **Tests**: announce seam + copy, haptics seam routing + no-throw, responsive math, GameScreen
  integration (announce/haptics fired by feedback kind and rewards; input labeled).
- **Out of scope (later stages)**: release automation (21), real device/tone haptic wiring at
  release, broader onboarding flow (owned by a future stage if any).

## Dependencies

13-animation-character-v1 (the reduce-motion primitives this stage builds on), 19-performance-security-v1
(the env-flag + inert-seam + `.env.example` documentation pattern), 14-discovery-world-v1 +
15-navigation-flow-v1 (the tab/screen structure the responsive change touches).