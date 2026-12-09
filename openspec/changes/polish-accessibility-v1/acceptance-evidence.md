# Acceptance Evidence — polish-accessibility-v1

Stage 20 ships after Stage 19; all changes implement the OpenSpec change
`openspec/changes/polish-accessibility-v1`. Every ADDED/MODIFIED requirement scenario below is
cross-checked against an automated test (command: `npm test`, full suite).

## ADDED: Announcement seam for screen readers

| Scenario | Test proving it |
| --- | --- |
| Correct answers are announced | `GameScreen announces to assistive tech and haptics > announces and taps success haptics when an answer is correct` (`src/components/__tests__/GameScreen.test.tsx`) — injects an announcer, renders a correct-graded session, asserts `announce('Nice one. Well done.', 'success')`. |
| Incorrect answers are announced | `... > announces and taps error haptics when an answer is incorrect` — asserts `announce('Not quite. Keep going.', 'error')`. |
| Earned rewards are announced at completion | `... > announces earned rewards and a success haptic when a session completes` — asserts `announce('You earned Sticker.', 'success')`. |
| No announcements fire without feedback | `... > does not announce rewards for a completed session with none earned` + existing `GameScreen answer feedback > shows no feedback before an answer is graded` — asserts the injected announcer is never called. |
| Copy builders pure + unit-tested | `src/a11y/__tests__/announce.test.ts > announcement copy` (feedback true/false, reward join, empty rewards). |

## ADDED: Inert, env-gated haptics seam

| Scenario | Test proving it |
| --- | --- |
| Haptics stay inert by default | `src/haptics/__tests__/haptics.test.ts` — `createHapticsService().available === false`, notification/impact/selection resolve without throwing; `EXPO_PUBLIC_HAPTICS_ENABLED` is documented in `.env.example` as `false`. |
| Haptics route to the injected service | `... > routes calls to the injected service` — injected service receives `notification('success')`, `impact('heavy')`, `selection()`. |
| Feedback/completion request the right kinds | `GameScreen announces to assistive tech and haptics > ...` — correct → `notification('success')`, incorrect → `notification('error')`, completion-with-rewards → `notification('success')`. |

## ADDED: Responsive breakpoints

| Scenario | Test proving it |
| --- | --- |
| Breakpoints classify by width | `src/theme/__tests__/responsive.test.ts > breakpointFor` — `<400`, `400–767`, `≥768` boundaries incl. exact edge values. |
| Values fall back per breakpoint | `... > responsiveValue` — per-breakpoint value preferred, missing table in `responsiveValue('tablet'...)` falls back to default. |
| Screen widens padding + keeps cap/centering | Existing `src/design-system/__tests__/screen.test.ts` (children, background, insets, `maxWidth` cap) still passes; padding becomes responsive via `useBreakpoints()` (`Screen.tsx`). |

## ADDED: Accessibility labels

| Scenario | Test proving it |
| --- | --- |
| Inputs and retry are labeled | Open-answer input: `GameScreen announces... > labels the open-ended answer input` via `getByLabelText('Type your answer')`. Nickname input: `accessibilityLabel="Nickname"` (`app/parent.tsx`). Retry: `accessibilityLabel="Retry"` (`src/components/OfflineBanner.tsx`). |

## MODIFIED: Screen content layout (was) fixed padding

| Scenario | Test proving it |
| --- | --- |
| Existing screen guarantees hold | `src/design-system/__tests__/screen.test.ts` still green (children + insets + `maxWidth`); only padding is responsive. |

## Release/devices note

Announcements work on any platform at any time. Real terminal vibration requires the
`expo-haptics` native module and a credentialed dev-client build; the stage ships the env-gated
seam (`EXPO_PUBLIC_HAPTICS_ENABLED=false`) so the switch-over at release is a single enabled flag.
Device-level tone/haptic verification is a release-stage activity documented in README Stage 20.

## Gates (2026-09-24, all green, on `qa`)

- `npm run typecheck` — clean
- `npm run lint` — 0 problems
- `npm run format:check` — all files Prettier clean
- `npm test` — 505 tests / 91 suites pass
- `npx expo-doctor` — 21/21 checks passed
- `npm run validate:env -- qa` — OK (label=qa, project=wondersprout-759a5)
- `npm run security:check` — OK, no secrets in the tracked working tree
- `npx openspec validate polish-accessibility-v1 --type change` — change is valid

No new runtime/build dependencies (`expo-haptics` deferred by design), no network, no cost, no
`prod` branch activity.