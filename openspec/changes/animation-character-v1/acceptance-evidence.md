## Acceptance Evidence — animation-character-v1

Cross-check of every scenario in the three delta specs against the implemented code, plus gate results.

### `motion-primitives` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Token-driven motion primitives — entrance plays once when mounted | `Reveal` in `src/motion/primitives.tsx` animates from `motion.reveal` (`fromY`, `fromOpacity`, duration) to rest with `Easing.out(Easing.cubic)`; token groups added to `src/theme/motion.ts`. Tests: `primitives.test.tsx` (Reveal renders + animates via reanimated mock). |
| — Primitive retriggers on a new key | Primitives key on the `retriggerId` prop in their `useEffect` deps, so `Reveal` replays for a new question id and `Pop`/`Pulse`/`Shake` replay per event; `pulse`/`offset`/`progress` reset before each run. Test: `primitives.test.tsx` (retrigger without crashing on id change). |
| — Non-active render | `active={false}` leaves the shared value at rest and the effect returns early; the child renders statically. Behavior exercised via `Pop`/`Pulse` active-gating in `WorldMap`/`FeedbackBanner`. |
| Reduced Motion support — Reduce Motion enabled | `ReduceMotionContext` (default off) drives every primitive; `src/motion/reduce-motion.tsx` reads `AccessibilityInfo.isReduceMotionEnabled` at boot (`ReduceMotionProvider` mounted in `app/_layout.tsx`) and via listener. When on, primitives return a plain `View` at rest. Tests: `reduce-motion.test.tsx`, `primitives.test.tsx`, `CelebrationOverlay.test.tsx` (no confetti). |
| — Reduce Motion re-enabled at runtime | The setting listener updates the context value; primitives read `useReduceMotion()` per render and stop animating (snap to rest) on the next render. |

### `celebration-feedback` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Session-completion celebration — celebration on completion with rewards | `buildCelebrationPlan` (`src/motion/celebrate.ts`) derives the overlay model (burst, stars, score, accuracy, rewarded names) from the completed session; `GameScreen` mounts `CelebrationOverlay` when `plan.burst && celebratedSessionId !== session.id`. Tests: `celebrate.test.ts` (plan derivation), `GameScreen.test.tsx` (overlay shown). |
| — completion without rewards | `plan.burst` is false with no rewarded items, so no overlay and no burst; the resting completion card renders. Tests: `celebrate.test.ts`, `GameScreen.test.tsx` (static summary). |
| — celebration retrigger on replay | `celebratedSessionId` guards once-per-completion; a new session id drives a fresh overlay. Tests: `GameScreen.test.tsx` (dismiss + same session no reopen, different session retriggers). |
| Answer feedback — correct | `FeedbackBanner` in `GameScreen.tsx` (Pulse, "Nice one!", `motion.feedback.correct`) renders above pick-one/pick-many options, keyed by the answered `questionId`. Tests: `GameScreen.test.tsx` (correct feedback, none before grading). |
| — incorrect | `FeedbackBanner` (Shake, "Not quite — keep going!", `motion.feedback.incorrect`) for incorrect evaluations. Tests: `GameScreen.test.tsx` (incorrect feedback). Feedback comes from `playSessionStore.lastResult` set on `submitAnswer` (`{ correct, questionId }`) and cleared on start/done; tests in `playSessionStore.test.ts`. |
| World-item unlock reward pop — unlocked tile pops | `WorldMap.tsx` snapshots unlocked tile ids at mount and renders `Pop active` for any tile unlocked since; `Pop` springs once. No store changes. |
| — no pop for already-unlocked tiles | Tiles unlocked before mount are in the snapshot, so they never pop; snapshot resets per mount. Tests: `WorldMap.test.tsx` (render/lock labels, unlock transition renders). |

### `character-visuals` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Content-driven character sprite — riv asset present | `resolveCharacterAsset` (`src/character/resolve.ts`) resolves `assetId` → `AssetDefinition` of kind `riv` with non-empty `path`; `CharacterSprite` (`src/character/Sprite.tsx`) then renders the Rive viewer via the static `riveAssets` registry (`resolveRiveResource`). Tests: `resolve.test.ts`, `Sprite.test.tsx` (RiveView rendered when the resource resolves). |
| — no riv asset or unknown asset | Missing `assetId`, unknown asset, non-`riv` kind, or empty path → emblem `AvatarBadge` fallback; wrapped in `RiveBoundary` + `useState` failure fallback so it never throws. Tests: `resolve.test.ts`, `Sprite.test.tsx` (fallback paths, mocked Rive failure). |
| Named character states — unknown state requested | `clampCharacterState` (`src/character/state.ts`) coerces anything outside `idle`/`celebrate` to `idle`; `CharacterSprite` also honors `celebrate` (via `Pop`). Tests: `state.test.ts`. |
| Avatar-to-character mapping | `characterForAvatar` (`src/character/map.ts`) maps avatar ids to bundled `characters` (six sprout entries added to `content-pack.json`); `ChildProfileCard` renders `CharacterSprite` for mapped avatars and keeps `AvatarBadge` otherwise. Tests: `map.test.ts`, `ChildProfileCard.test.tsx` (mapped + unmapped), `Sprite.test.tsx`. |

### Gates

| Gate | Result |
| ---- | ------ |
| `npm run typecheck` | pass |
| `npm run lint` | pass (0 problems) |
| `npm run format:check` | pass |
| `npm test -- --ci` | 52 suites / 300 tests pass |
| `npx expo-doctor` | 21/21 checks pass |
| `npm run validate:env -- qa` | OK (label=qa) |
| `npx openspec validate animation-character-v1 --type change` | pass |
| New deps / services | none; `expo`, `expo-auth-session`, `expo-linking`, `expo-router` patch-aligned via `npx expo install` |
| `.riv` assets | zero bundled; Rive path requires a static registry entry (`src/character/riveAssets.ts`) when a `.riv` is added later |
| Domain layers | `db`/`sync`/`parents`/firestore untouched; new code lives in `src/motion`, `src/celebration`, `src/character`, with `GameScreen`/`WorldMap`/`ChildProfileCard`/`playSessionStore`/home-tab `pack` prop as the only consumers |