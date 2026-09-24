## Context

WonderSprout already ships `react-native-reanimated` 4.5.1 (worklets via `react-native-worklets`),
`@shopify/react-native-skia` 2.6.2, and `@rive-app/react-native` 0.4.20 as dependencies — this stage
introduces no new packages. Today the only motion is `src/design-system/PressedScale.tsx` (Reanimated
shared value + `withTiming`, reading `motion.press`) and `src/theme/motion.ts` holds a two-field token
set. The design system is entirely experimental-free (no style injection constraints) and Test Renderer
already runs Reanimated via `setUpTests()` (jest.setup.js:15). The content model (`src/data/model`)
defines `CharacterDefinition { id, name, emblem, assetId? }`, `AssetDefinition { id, kind, path }` with
`ASSET_KINDS` including `'riv'`, but no asset is referenced in the bundled `content-pack.json` today.
The game completion lives in `GameScreen` (`session.state === 'complete'` branch, `session.rewarded`
list); answer submission resolves in `app/play/[gameId].tsx` via `submitAnswer(...).result`; world
unlocks live in `WorldMap` rendering `WorldTile` with a `locked` flag.

## Goals / Non-Goals

**Goals:**
- One reusable motion toolkit (event-driven props, tokenized, reduced-motion aware) and all three
  new effect families built on top of it, so future screens never hand-roll worklets.
- A data-driven character sprite with a first-class fallback path (the project must stay fully green
  even with zero `.riv` assets committed).
- Deterministic, unit-testable pure logic (motion gating, character/asset resolution, celebration
  state) separated from the tiny component shells that mount effects.
- Respect OS Reduce Motion and never let an animation block interaction, tests, or the parent of a
  crash.

**Non-Goals:**
- No brand-new animation engines, no Lottie, no new dependencies.
- No authored `.riv` content pipeline or file hosting — Rive is exercised through the resolver +
  fallback; real `.riv` files are optional for later stages.
- No animation of remote/cloud content; no per-question bespoke effects (all feedback derives from the
  existing `result`/`rewarded` events).
- No changes to the content model types, store shapes, sync, or Firestore rules.
- No looping background effects on idle screens (perf + battery on Android-first).

## Decisions

### 1. Pure logic first, thin presentational components (`src/motion/` + siblings)
Keep all decision logic in pure, testable modules so jest never needs a native runtime:
- `src/motion/reduce-motion.ts` — `ReduceMotionProvider` reading `AccessibilityInfo.isReduceMotionEnabled`
  + `useReduceMotionMotion`; the setting is captured once at boot and on change, exposed via context so
  component tests can inject either value.
- `src/motion/primitives.tsx` — `Reveal` (entrance), `Pop`/`Pulse` (celebration micro-motion), `Shake`
  (error feedback). Each takes `active?: boolean`, optional `key` for retrigger, and when Reduce Motion
  is on renders children at rest with no shared values. Built strictly on Reanimated shared values +
  `withTiming`/`withSpring` + `withSequence`, reading `motion.*` tokens.
- `src/motion/celebrate.ts` — pure `CelebrationPlan` derivation: given session stats + rewards +
  reduceMotion, produce the static/dynamic screen model the overlay renders. Unit-tested.
- `src/motion/index.ts` barrel.

Why primitives over a generic engine: the roadmap wants reusable event-driven components; a generic
config-driven motion framework is over-abstraction at this size and would defer the real product value
(the three effect families).

### 2. Motion tokens stay in `src/theme/motion.ts`
Extend the existing token module (not a new namespace) with `ease` presets and `celebrate`,
`feedback.confirm/error`, and `reveal` groups; reduce motion overrides timing to `0` in the components
(GameScreen never sees the tokens directly). Alternative — per-component constants — rejected: it would
bypass the design system's single source of truth and drift from the Stage 04 patterns.

### 3. Celebration is derived from the existing completion event, not a new store
`GameScreen`'s `session.state === 'complete'` branch already has `session.rewarded`, `score`, and
`accuracy`. The overlay is purely derived + local component state (`seenForSessionId`) so a
"play again" re-mount triggers a fresh celebration with no progression-store changes. Confetti burst
uses Reanimated particles (RN views) — no Skia required — and `useReducedMotion` gates everything
off statically when on.

Why not Skia for the burst: a real-time Skia canvas needs native renderers and injects a heavyweight
runtime into the test env; pure-view particles hit all the spec scenarios deterministically. Skia
remains the tool for any future authored art, but nothing this stage's specs need forces it.

### 4. Answer feedback derives from the submission result mutation already in `play/[gameId].tsx`
The route currently calls `submitAnswer(answer)` and, on `result`, `recordResult(...)`. We add a tiny
feedback slice to the play session store (`lastResult: 'correct' | 'incorrect' | null` for the current
visit/question) — a transient, non-persisted field — that `GameScreen`'s `QuestionOptions` reads to
play confirm/shake on the picked option. No persistence, no sync impact, resets on new question.

### 5. Character sprite: resolver + Rive-backed component with guaranteed fallback
`src/character/`:
- `resolve.ts` (pure): `resolveCharacterAsset(character, pack)` → `AssetDefinition | null`; given the
  kind-`riv` guard and path, plus `characterAssetPath` deciding `assets/<path>` for `require`.
- `map.ts` (pure): `AVATAR_CHARACTER_URLS` mapping avatar ids (`sprout-*`) → bundled character ids; the
  bundled `content-pack.json` gains character entries. `characterForAvatar(avatarId)` returns the
  mapping or null; the sprout characters are authored to match the six avatar ids.
- `Sprite.tsx`: if resolve yields a valid riv asset and Rive init allows it, mount Rive with named
  states `idle`/`celebrate`; otherwise render the character `emblem`/avatar badge. Wrapped in an error
  boundary so a Rive failure degrades to the emblem tile (spec: "never errors").
- `CharacterState` type = `'idle' | 'celebrate'`; unknown states ignored (`useCharacterState` clamps).

Why Rive + fallback: the content model already models `riv` assets and Rive is an installed dep; the
fallback keeps the app shippable before real art exists, which the non-goals insist on.

### 6. World-item unlock pop without history bookkeeping
`WorldMap` remembers the last rendered unlock-set per mount (`useMemo` snapshot of unlocked tile ids);
on first render no pop, on subsequent renders tiles newly unlocked relative to the snapshot pop once.
Local, ephemeral, no store change. Alternative — a `lastUnlockTs` in the store — rejected (write churn
on a sign-in-independent slice with no consumer).

### 7. Test strategy: mock the native vendors, test the pure logic
`jest.setup.js` gains mocks for `@rive-app/react-native` (renders `null`/fallback host) and, if
surface-mounted, `@shopify/react-native-skia` (static pass-through) — plus these stay in
`transformIgnorePatterns`. Component tests cover: primitives render rest under Reduce Motion, the
celebration state machine (once, replay, rewards/none), GameScreen mounts overlay on completion,
sprite fallback for unknown/missing assets, and the avatar→character map. Pure modules (`resolve`,
`map`, `celebrate`, reduce-motion reducer) get direct unit tests.

### 8. Wiring without touching domain boundaries
Hosts: `GameScreen` (celebration + feedback), `WorldMap` (unlock pop), `ChildProfileCard` (sprite).
Zero changes to `src/db`, `src/sync`, `src/parents`, progression store persistence, or Firestore.

## Risks / Trade-offs

- [Rive native init can crash/misbehave on real devices] → Sprite wrapped in an error boundary with
  deterministic badge fallback; jest mocks the library so tests never touch native.
- [Reanimated v4 worklet/plugin constraints in jest] → existing `setUpTests()` handles it; primitives
  keep all animation inline in `useAnimatedStyle` worklets and never run worklets in `useEffect`.
- [Reduce Motion reads are async — first frame could flash motion] → provider blocks with a "reduce
  assumed off until read, then re-render" policy is insufficient; instead default to the installed
  value cached at boot and treat the async read as the initial render gate (render children normally,
  swap to static via state before commit of any keyframe using `useLayoutEffect`-safe re-mount with
  `key`). Mitigation: components render at rest for the very first frame when Reduce Motion later
  resolves true.
- [Newly unlocked tile pop may replay on tab switches] → pop set is per `WorldMap` mount (per tab
  focus); document as intended; avoid a global store.
- [Skia dependency unused this stage] → stays installed for later authored art; no new native surface,
  no new config.
- [Celebration overlay could block "Play again"] → overlay is dismissible and auto-dismisses on the
  existing "Play again"/done actions; reduced-motion path renders the static summary directly.
- [Wrong-answer shake + immediate next question races] → `lastResult` field clears on the next
  `submitAnswer`/`displayIndex` change; effect duration is shorter than the advance delay in
  `play/[gameId].tsx`'s flow (existing timing).