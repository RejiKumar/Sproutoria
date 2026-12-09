# Design: polish-accessibility-v1

## Decision 1 — Announcement feedback is an injectable seam, not a component

Game feedback (correct/incorrect) and reward summaries live in `GameScreen`. Instead of threading
props down or building a context, Stage 20 exposes `announce(message, kind)` from `src/a11y/announce.ts`
that routes to an injectable `Announcer` (default `AccessibilityInfo.announceForAccessibility`,
swappable via `setAnnouncerForTesting` for deterministic tests). `FeedbackBanner` announces on the
`questionId` transition it already keys its animations on, and the completion path announces earned
rewards. Copy builders (`feedbackAnnouncement`, `rewardAnnouncement`) are pure and unit-tested, and
the announcement kinds (`info|success|error`) give a future speech-synthesis integration a
classification hook.

## Decision 2 — Haptics stay inert behind the existing env-flag pattern (no expo-haptics)

Real vibration needs the `expo-haptics` native module and a credentialed dev-client build — neither
belongs in this stage. `src/haptics/service.ts` defines `HapticsService` (notification/impact/selection),
a `NoopHapticsService`, and `createHapticsService()` that returns Noop unless
`EXPO_PUBLIC_HAPTICS_ENABLED=true` (documented default false; the enabled branch documents where the
real module plugs in at release). The same `GameScreen` points that announce also call
`getHapticsService().notification('success'|'error')`, which is safe by default. This mirrors the
billing/notifications/app-check/metrics seams exactly, so the release stage swaps one wiring point.

## Decision 3 — Responsive layout is a small pure utility + one safe wiring

The design-system `Screen` already caps and centers content width (`spacing.maxWidth`). Stage 20 adds
`src/theme/responsive.ts` (pure `breakpointFor`, `responsiveValue`, and the `useBreakpoints()` hook)
and widens `Screen` horizontal padding from `spacing.lg` to `spacing.xl` on tablet/wide breakpoints.
This is the single, visually safe responsive wiring; deeper per-screen responsive work is deliberately
avoided to keep the stage honest and low-risk (tests only assert maxWidth/insets/children, none
assert padding).

## Decision 4 — Missing a11y labels are filled at the source, not with wrapper components

The empty jest-runner-friendly audit of `TextInput`s and icon-only buttons found three real gaps:
the game open-answer input, the parent "Nickname" input, and the `OfflineBanner` Retry button.
Each gets an explicit `accessibilityLabel`. Tab icons already carry titles/labels and motion is
already reduce-motion aware, so no restructuring is needed there.

## Consequences

- **Positive**: screen-reader users get spoken answer/reward feedback; haptic devices can switch on
  feeedback without code changes at release; wide-screen padding reads better; every change is pure,
  unit-tested, and additive.
- **Negative**: no real vibration until the release stage installs `expo-haptics` and sets the flag
  (honest limitation of an uncredentialed build); announcements are one-shot (no queueing for
  rapid-fire questions — acceptable for this title's pacing).
- **Neutral**: `useBreakpoints` re-reads on dimension changes (standard RN behavior); all seams are
  inert by default so existing tests/behavior are untouched.

## Design Constraints

- Zero new runtime or build dependencies (no `expo-haptics`); zero network; zero cost; no
  future-stage features (real device audio/haptics are explicitly deferred).
- Announcements and haptics only fire on genuine feedback/completion transitions, keyed by the same
  identifiers the animation layer uses, so reduce-motion and a11y never conflict.
- All new modules are fully unit-testable with injected seams; the default paths are no-ops.