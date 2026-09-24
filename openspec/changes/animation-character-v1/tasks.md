## Stage 13: animation-character-v1

## 1. Motion foundation

- [x] 1.1 Extend `src/theme/motion.ts`: add `ease` presets and `reveal`, `celebrate`,
  `feedback.correct/incorrect` token groups; keep existing `press`/`transition` shapes; update any
  token consumers (only `PressedScale` today)
- [x] 1.2 `src/motion/reduce-motion.tsx`: `ReduceMotionProvider` + `useReduceMotion()` reading
  `AccessibilityInfo.isReduceMotionEnabled`, cached at boot with `ReduceMotionContext` injection for
  tests
- [x] 1.3 `src/motion/primitives.tsx`: `Reveal`, `Pop`, `Pulse`, `Shake` — props `active`, optional
  `retriggerId`, tokenized `withTiming`/`withSpring`, render-at-rest when Reduce Motion is on
- [x] 1.4 `src/motion/index.ts` barrel re-exporting primitives + hooks
- [x] 1.5 Unit tests: `reduce-motion` provider/context; primitives render at rest under Reduce
  Motion and retrigger on `retriggerId` change (component tests with reanimated mock)

## 2. Celebration service

- [x] 2.1 `src/motion/celebrate.ts` pure `buildCelebrationPlan` (session stats + `rewarded` +
  reduceMotion → overlay model) with unit tests (rewards/none, reduce motion static, star counts)
- [x] 2.2 `src/celebration/CelebrationOverlay.tsx`: tokenized confetti burst (Reanimated view
  particles), stars/score, rewarded names, dismissible, full-screen at the route root via
  `absoluteFill`; reduced-motion path renders the static summary without burst
- [x] 2.3 Wire into `GameScreen` completion branch: derive overlay from `session.rewarded`, track
  `celebratedSessionId` for once-per-completion (+ fresh on replay), keep "Play again"/onDone action
- [x] 2.4 Component tests: overlay shows once with rewarded names, none without rewards, retriggers on
  replay, respects Reduce Motion, dismisses without blocking Play again

## 3. Answer feedback

- [x] 3.1 `playSessionStore` transient `lastResult: AnswerFeedback | null` field (no
  persistence/sync), set on `submitAnswer`, cleared on `startSession`/`done`
- [x] 3.2 `GameScreen`/`QuestionOptions`: `FeedbackBanner` shows confirm (Pulse) on correct / shake +
  "not quite" on incorrect, keyed by the answered `questionId`; reads `motion.feedback.*` tokens only
- [x] 3.3 Tests updated/added: correct/incorrect feedback renders and clears on next interaction;
  existing `GameScreen.test.tsx`/`play-route.test.tsx` stay green

## 4. Character visuals

- [x] 4.1 `src/character/resolve.ts` pure asset resolution: `resolveCharacterAsset(character, pack)`
  → `AssetDefinition | null` with unit tests (riv present, unknown kind, unknown/absent id)
- [x] 4.2 `src/character/state.ts`: `CharacterState = 'idle' | 'celebrate'` + `clampCharacterState`
  (unknown → idle) with tests
- [x] 4.3 `src/character/Sprite.tsx`: error-boundary-wrapped `CharacterSprite` rendering Rive
  (`@rive-app/react-native`, named states) when the asset resolves, else the emblem/avatar badge
  fallback; never throws
- [x] 4.4 `src/character/map.ts` + bundled content: add bundled `characters` entries for the six
  sprout ids (`sprout-flower`, `sprout-ladybug`, `sprout-sun`, `sprout-caterpillar`, `sprout-leaf`,
  `sprout-raindrop`) with emblems and `assetId: null`; `characterForAvatar(avatarId)` mapping + tests
- [x] 4.5 `ChildProfileCard`: render `CharacterSprite` for mapped avatars, existing `AvatarBadge`
  fallback otherwise; component + route tests updated (mapped + unmapped paths)
- [x] 4.6 `jest.setup.js`/`jest.config.js`: mock `@rive-app/react-native` (+ `@shopify/react-native-skia`
  if surface-mounted) and keep them in `transformIgnorePatterns`; sprite fallback test with a mocked
  Rive failure

## 5. World unlock pop

- [x] 5.1 `WorldMap`: per-mount snapshot of unlocked tile ids; newly unlocked tiles (vs snapshot) pop
  once via `Pop` on subsequent renders; first render never pops; no store changes
- [x] 5.2 Component tests: new unlock pops, already-unlocked tiles do not pop on mount, snapshot
  resets per mount

## 6. Gates + Evidence

- [x] 6.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`
  (21/21), `npm run validate:env -- qa`
- [x] 6.2 `npx openspec validate animation-character-v1 --type change` passes; README Stage 13
  section + `acceptance-evidence.md` written
- [x] 6.3 No new deps/services; zero `.riv` files required to pass; Rive/Skia only mocked in tests;
  no domain-layer changes (db/sync/parents/Firestore untouched)

## 7. Acceptance

- [x] 7.1 Confirm by test: primitives respect Reduce Motion and retrigger; celebration exactly once
  per completion with rewards and static without; feedback correct/incorrect works; sprite falls back
  to emblem for missing/unknown assets and maps bundled avatars; world unlocks pop once per mount
- [ ] 7.2 Confirm git status contains only Stage 13 changes on `qa`; `prod` untouched