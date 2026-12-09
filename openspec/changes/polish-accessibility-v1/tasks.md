## Stage 20: polish-accessibility-v1

## 1. Announcement seam

- [x] 1.1 `src/a11y/announce.ts`: `announce(message, kind)` w/ injectable announcer
  (`setAnnouncerForTesting`), default `AccessibilityInfo.announceForAccessibility`, pure
  `feedbackAnnouncement(correct)` + `rewardAnnouncement(names)`
- [x] 1.2 `src/a11y/__tests__/announce.test.ts` (routing + kinds, copy builders, seam reset + native
  default no-throw)

## 2. Game feedback integration

- [x] 2.1 `GameScreen`: `FeedbackBanner` announces + requests haptics on the `questionId`-keyed
  correct/incorrect transition
- [x] 2.2 `GameScreen`: completion path announces earned reward(s) (+ success haptic)
- [x] 2.3 GameScreen tests (announce/haptic correctness per feedback kind; rewards announce; silent
  when nothing earned; no-reward completion silent)

## 3. Inert haptics seam

- [x] 3.1 `src/haptics/service.ts`: `HapticsService` (notification/impact/selection),
  `NoopHapticsService`, `createHapticsService()` env-gated `EXPO_PUBLIC_HAPTICS_ENABLED` (no
  `expo-haptics` package), `getHapticsService`/`setHapticsServiceForTesting`
- [x] 3.2 `src/haptics/__tests__/haptics.test.ts` (inert default + no-throw, injected routing,
  seam reset)

## 4. Responsive layout

- [x] 4.1 `src/theme/responsive.ts`: `BREAKPOINTS` (compact 400 / tablet 768), `breakpointFor`,
  `responsiveValue(breakpoint, { default, at })`, `useBreakpoints()`
- [x] 4.2 `src/theme/__tests__/responsive.test.ts` (threshold classification, per-breakpoint value +
  fallback)
- [x] 4.3 `Screen`: padding `lg` → `xl` at tablet/wide (maxWidth cap + centering unchanged)

## 5. A11y label enrichment

- [x] 5.1 `accessibilityLabel` added to: game open-answer `TextInput`, parent "Nickname" `TextInput`,
  `OfflineBanner` Retry button
- [x] 5.2 GameScreen test: open-answer input queryable by its label

## 6. Gates + evidence

- [x] 6.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`,
  `npm run validate:env -- qa`, `npm run security:check` — all green
- [x] 6.2 `npx openspec validate polish-accessibility-v1 --type change` passes;
  `acceptance-evidence.md` cross-checks every spec scenario
- [x] 6.3 `.env.example` documents `EXPO_PUBLIC_HAPTICS_ENABLED=false`; README Stage 20 section; no
  new deps/services/network

## 7. Acceptance

- [x] 7.1 Confirm by test: announce routing + copy; haptics inert default + injected routing;
  breakpoint math; Screen padding wide; GameScreen announce/haptic wiring; labels queryable
- [x] 7.2 Confirm git status contains only Stage 20 changes on `qa`; `prod` untouched