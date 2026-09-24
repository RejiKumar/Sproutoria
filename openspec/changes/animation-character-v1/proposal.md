# Stage 13 — animation-character-v1

## Why

WonderSprout currently renders every state change instantly: the only motion in the codebase is the
`PressedScale` press-in/out micro-interaction. Completing a game pops static text, world-item unlocks
appear with no acknowledgment, profile cards swap emoji with no personality, and no feedback is given
on a wrong answer. The design system and game engine are both event-driven but have no reusable motion
layer to hang those events off, so animation would otherwise be bolted into individual screens —
exactly the one-hardcoded-effect-per-screen pattern the roadmap forbids. The bundled content model
already declares `CharacterDefinition` (with optional `assetId`) and `ASSET_KINDS` includes `'riv'`,
but nothing renders a character visual at all.

## What Changes

- New motion layer: extended, tokenized motion presets (`src/theme/motion.ts`) plus a set of reusable,
  event-driven Reanimated primitives (entrance, pulse, pop, shake) that every screen composes from.
- Celebrations: a `CelebrationOverlay` that fires once on session completion (stars, reward names,
  confetti) and a lighter reward-pop pulse for world-item unlocks — both data-driven off the existing
  `session.rewarded` / world state, no per-game screens.
- Feedback states: correct/incorrect answer feedback in the game question flow (scale/shake/color via
  the same primitives), and a score/XP counter tween on the completion screen.
- Character visuals: a content-driven `CharacterSprite` that resolves a `CharacterDefinition` through
  its `assetId` → `AssetDefinition(kind: 'riv')` path, plays named Rive states (`idle`, `celebrate`),
  and falls back to the existing `AvatarBadge` emblem when no riv asset is bundled or Rive cannot
  initialize; the Home profile card becomes the first host, with the avatar id mapping to a bundled
  character id.
- Performance-safe rendering: motion respects the OS "Reduce Motion" setting (`AccessibilityInfo`)
  and is skipped/degraded when on; effects unmount when a screen is not the active tab; no new
  network calls, no new services, all animation local to the device.
- Tests for the motion reducer/state logic, the character resolver/fallback, celebration state
  machine, and component rendering (Reanimated/Skia/Rive mocked in `jest.setup.js`); existing suites
  and gates stay green.

## Capabilities

### New Capabilities

- `motion-primitives`: reusable, tokenized, reduced-motion-aware Reanimated animation primitives
  (entrance, pulse, pop, shake) and the extended motion token set every other screen composes from.
- `celebration-feedback`: event-driven session-completion celebration and in-game correct/incorrect
  answer feedback states, plus the world-item unlock reward pop — all driven by existing domain
  events and content data, never per-question code.
- `character-visuals`: data-driven character sprite rendering — content-model `CharacterDefinition`
  resolved through `assetId`/`AssetDefinition` to a Rive asset with named states, deterministic
  fallback to the emblem badge, and avatar→character mapping for the child profile.

### Modified Capabilities

- (none — `openspec/specs` has no synced requirement specs yet; no existing capability's
  spec-level behavior changes.)

## Impact

- **New code**: `src/motion/` (primitives + reduce-motion hook), `src/celebration/` (overlay/state
  derivation), `src/character/` (sprite + asset/state resolution), plus the first wired call sites.
- **Modified**: `src/theme/motion.ts` (tokens), `src/components/GameScreen.tsx` (celebration mount +
  answer feedback), `src/components/WorldMap.tsx` (unlock pop), `src/components/ChildProfileCard.tsx`
  (character sprite), `src/design-system/index.ts` (re-export), `jest.setup.js`/`jest.config.js`
  (Reanimated/Skia/Rive test mocks + transform ignore), `app.json`/`package.json` (no new deps —
  `@rive-app/react-native`, `@shopify/react-native-skia`, `react-native-reanimated` are already
  installed), README Stage 13 section.
- **Data**: one bundled `.riv` character asset may be added under `assets/` (optional — fallback path
  is first-class and the stage must pass with zero riv files present).
- **Unaffected**: SQLite/sync/parent gates, Firebase rules, gameplay content model, existing store
  APIs, cost guardrails (no new services; all rendering on-device).