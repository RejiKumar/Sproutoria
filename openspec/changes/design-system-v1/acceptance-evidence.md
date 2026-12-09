## Acceptance Evidence — design-system-v1

Cross-check of every scenario in the two delta specs (`design-tokens`, `design-components`)
against the implemented code.

### `design-tokens` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Single source of truth for surface values | `src/theme/palette.ts` holds the only raw hex values in `app/` + `src/` (grep confirms every `#…` lives in the palette); `colors.ts` maps semantic roles to palette entries. |
| Typed token facade | `src/theme/index.ts` exports `theme` (`{ colors, palette, spacing, radii, typography, motion }` as `const`) plus typed subsets (`SemanticColor`, `PaletteColor`, `SpacingToken`, `RadiusToken`, `TypographyVariant`, `TextStyleShape`); every consumer imports from `@/theme`, never raw values. |
| Spacing scale + responsive max-width cap | `src/theme/spacing.ts`: ordered `xxs(4) < xs(8) < sm(12) < md(16) < lg(24) < xl(32) < xxl(48)` plus `maxWidth: 720`; consumed by `Screen` content cap and all components. |
| Radii for rounded colorful surfaces | `src/theme/radii.ts`: `sm(8) < md(12) < lg(16) < xl(24) <= pill(999)`; used by `Button`, `Card`, `AvatarBadge`, parent/sign-in inputs. |
| Typography variants | `src/theme/typography.ts`: `title/heading/body/caption/label` with `fontSize`, `lineHeight`, `fontWeight`; consumed by `Text` and via `theme` facade. |
| Motion presets | `src/theme/motion.ts`: `press { scale: 0.97, duration: 90 }` and `transition { duration: 240 }`; consumed by `PressedScale` (Reanimated). |
| Deterministic per-seed accents | `src/theme/accent.ts`: `pickAccent(seed)` hashes a string/number id to one of five `accent*` keys; `accentColor(seed)` returns the hex; used by `AvatarBadge` and `Card`. |
| Colors are WCAG-AA legible against expected backgrounds | `src/theme/__tests__/tokens.test.ts` computes WCAG contrast (luminance + ratio) and asserts: `text` on `background`/`backgroundAlt` ≥ 7, `textMuted` on `background` ≥ 4.5, `textOnBrand`/`textInverse` on `primary` ≥ 4.5, `danger` on `background` ≥ 4.5, `onDanger` on `danger` ≥ 4.5. |
| Semantic color completeness / distinct primary vs danger | `tokens.test.ts` asserts the full expected key set and `colors.primary !== colors.danger`. |

### `design-components` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| `Screen` atmosphere + safe area + responsive cap | `src/design-system/Screen.tsx` renders a `background` View, applies `useSafeAreaInsets()` top/bottom padding, centers content with `maxWidth: spacing.maxWidth`. Test: `screen.test.tsx` (children render; insets padding; background; max-width). |
| `PressedScale` Reanimated press feedback | `src/design-system/PressedScale.tsx` wraps an animated `Pressable` using `useSharedValue`/`withTiming` scaled by `motion.press`; used by `Button` and pressable `Card`. Jest is mocked via `jest.setup.js` (worklets mock + reanimated `setUpTests()`). |
| `Text` variants + color tokens | `src/design-system/Text.tsx` maps `variant` → `typography[variant]` and `color` → `colors[color]`, spreading caller style last. Test: `text.test.tsx` (defaults, title variant, color token, style override). |
| `Button` primary/secondary, loading, disabled | `src/design-system/Button.tsx`: primary (brand green + `textOnBrand`), secondary (surfaceMuted + border), `loading` → `ActivityIndicator` with `testID=ds-button-loading` + press blocked, `disabled` → press suppressed (`onPress` undefined), `accessibilityLabel` override, `accessibilityState`. Tests: `button.test.tsx`. |
| `Card` colorful rounded + optional press | `src/design-system/Card.tsx`: surface bg, `radii.lg`, 2px accent border from `accentColor(id)`, optional `onPress` renders as pressable button with feedback. Test: `card.test.tsx`. |
| `AvatarBadge` deterministic accent + emoji | `src/design-system/AvatarBadge.tsx`: size-scaled emoji on a `pill`-radius badge colored by `accentColor(id)` with `accessibilityLabel=emoji` and a min-size clamp (24). Test: `avatar-badge.test.tsx`. |
| Presentational only — no game/progression/content logic | `src/design-system/` imports only tokens + React Native + Reanimated; no data/auth/content dependencies. |
| All existing surfaces restyled, behavior unchanged | `app/(tabs)/_layout.tsx` (tab tint + bar/scene), `app/(tabs)/{index,world,play,progress}.tsx`, `app/parent.tsx`, `app/sign-in.tsx`, `app/_layout.tsx` (`StatusBar style="light"`), `app.json` splash `backgroundColor: #17113B`, `src/components/{state-views,parent-gate,env-banner}.tsx`. Test-anchored strings preserved (home-tab and parent-gate suites pass, now wrapped in a `SafeAreaInsetsContext.Provider`). |

### Gates & scope

- `npm run typecheck` — clean.
- `npm run lint` — clean.
- `npm run format:check` — clean.
- `npm test` — 19 suites / 84 tests pass.
- `jest.setup.js` — mocks `react-native-worklets` (`src/mock`) and calls reanimated `setUpTests()` so Reanimated components render under jest.
- Scope: no new dependencies, no new env vars, no Firestore/network changes (verified in `git status` — only Stage 04 paths + the pre-existing untracked design-system-v1 change dir).