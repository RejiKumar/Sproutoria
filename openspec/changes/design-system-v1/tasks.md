## 1. Design Tokens

- [x] 1.1 Create `src/theme/palette.ts` with the raw palette (~15 colors: night/atmosphere/surface greens-greys replaced by deep indigo/plum + playful accents) typed as a const object
- [x] 1.2 Create `src/theme/colors.ts` mapping semantic roles (background, backgroundAlt, surface, surfaceMuted, primary, accent(s), text, textMuted, textInverse, border, danger, onDanger) to palette entries, typed
- [x] 1.3 Create `src/theme/spacing.ts` (space scale + `maxWidth` content cap) and `src/theme/radii.ts` (sm/md/lg/xl rounded-card radii), typed consts
- [x] 1.4 Create `src/theme/typography.ts` (variant map: title/heading/body/caption/label with size, weight, lineHeight) and `src/theme/motion.ts` (`press` scale/duration/easing, `transition` duration/easing), typed consts
- [x] 1.5 Export `src/theme/index.ts` facade (single `theme` object + typed subsets) with no unused exports

## 2. Design-System Components

- [x] 2.1 Create `src/design-system/PressedScale.tsx`: Reanimated wrapper translating children's press state via `motion.press` tokens
- [x] 2.2 Create `src/design-system/Screen.tsx`: dark atmosphere background, safe-area insets, centered responsive max-width content
- [x] 2.3 Create `src/design-system/Text.tsx`: named variants mapped to `typography` tokens with color support
- [x] 2.4 Create `src/design-system/Button.tsx`: primary/secondary variants, loading (ActivityIndicator + disabled), disabled state, press handler via PressedScale
- [x] 2.5 Create `src/design-system/Card.tsx`: colorful rounded surface card, optional `onPress` with feedback, token colors/radii
- [x] 2.6 Create `src/design-system/AvatarBadge.tsx`: deterministic accent badge rendering a child avatar emoji at a given size
- [x] 2.7 Export `src/design-system/index.ts` facade; keep components presentational (no game/progression/content logic)

## 3. Apply the Visual System

- [x] 3.1 Restyle `src/components/state-views.tsx` (LoadingState/EmptyState/ErrorState) to tokens/components preserving test-anchored strings
- [x] 3.2 Restyle `src/components/parent-gate.tsx` and `src/components/env-banner.tsx` to tokens/components preserving behavior
- [x] 3.3 Restyle `app/(tabs)/_layout.tsx` tab bar colors to `theme` tokens
- [x] 3.4 Restyle Home/World/Play/Progress tabs to use `Screen`/`Text`/components with tokens; keep all routes, handlers, and state logic identical
- [x] 3.5 Restyle `app/parent.tsx` and `app/sign-in.tsx` to tokens/components (forms, cards, buttons, errors) with no auth/route behavior change
- [x] 3.6 Grep the repo for lingering raw-hex style values in `app/` and `src/components|design-system|theme` and replace any that remain (exceptions: Storybook-free test fixtures, README)

## 4. Tests

- [x] 4.1 Add `src/theme/__tests__/tokens.test.ts`: every semantic color/spacing/radius/typography/motion member resolves to a defined value; primary/danger distinct; text colors contrast with expected backgrounds
- [x] 4.2 Add `src/design-system/__tests__/text.test.tsx`: each variant renders with its token-implied expectations
- [x] 4.3 Add `src/design-system/__tests__/button.test.tsx`: primary press invokes handler; loading renders indicator and disables press; disabled suppresses handler
- [x] 4.4 Add `src/design-system/__tests__/card.test.tsx`: static renders; pressable invokes handler
- [x] 4.5 Add `src/design-system/__tests__/avatar-badge.test.tsx`: renders avatar emoji at the given size; deterministic accent per avatar id
- [x] 4.6 Add `src/design-system/__tests__/screen.test.tsx`: renders children; applies safe-area insets; atmosphere background and responsive max-width cap
- [x] 4.7 Verify all existing suites (auth, parents, config, data, parent-gate, state-views, offline, home-tab) still pass; home-tab/parent-gate now render `Screen`, so they wrap renders in a `SafeAreaInsetsContext.Provider`

## 5. Quality Gates & Documentation

- [x] 5.1 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, and `npm test`; fix all findings
- [x] 5.2 Update README with the Stage 04 design-system description, token/component inventory, and usage note
- [x] 5.3 Cross-check every scenario in `design-tokens` and `design-components` specs against implementation and record acceptance evidence

## 6. Acceptance Verification

- [x] 6.1 Confirm no Stage 05+ scope was introduced (no content model, game engine/games, world-building, progression/rewards, child-profile/session, parent dashboard, offline sync, animation/characters stage, analytics/notifications/monetization, Cloud Functions, new backend)
- [x] 6.2 Confirm no new dependencies, no new environment variables, and no Firestore/network changes
- [x] 6.3 Confirm git status reflects only Stage 04 changes on `qa`, prod untouched, and nothing is committed until PO approval