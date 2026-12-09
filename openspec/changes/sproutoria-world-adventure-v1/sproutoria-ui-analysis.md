# Sproutoria UI analysis — premium storybook world, not a dashboard

This reference records how the child-facing art direction is implemented and confirms it reads as a
premium storybook world rather than a management dashboard. It is the companion to Group 8
(accessibility, performance, visual polish) and grounds the direction claim in the actual design
tokens, surface structures, and motion primitives — not in a screenshot-byte comparison.

## 1. The palette is atmosphere, not information density

The semantic tokens in `src/theme/colors.ts` come from a place, not from a chart. The base is the
golden UI reference's night: `background` is `palette.gameAbyss` (near-black blue), surfaces are
`snow`, `steel`, and `navyLight` translated from `palette.gameSnow` / `gameSteel` / `gameNavyLight`,
and the accent notes are the storybook primaries `sky`, `sun`, `berry`, `grape`, `leaf`, and the
sprout seed's `brandGreen`. Text is near-white `gameSnow` on every panel, exactly as a title slate
behaves, and the dashboard tell — multiple saturated data colors on one neutral background — never
exists.

The world roles are tokens too: `growth` / `discovery` / `creation` tint a destination by what it is
*for*, and `lockedSurface` / `gatedSurface` are always paired with a word or glyph in the same
render (see 8.2), because colour is never the only signal.

## 2. The world is a map first, a state machine second

`app/(tabs)/world.tsx` (WORLD) reads like a picture book page, top to bottom:

- A `GameTopBar` and `BrandMark` frame the page like a storybook cover, not a toolbar.
- The world's own name is a heading (`testID="world-name"`), under a one-line meta
  ("N/N games ready"), not a metrics grid.
- An `AdventurePath` (winding Skia trail with dotted stepping stones) snakes down the page: numbered
  circular nodes, one per game, with the child's `CharacterSprite` riding on the current level.
- A `WorldMap` grows fixed tiles per zone: banner-titled zones (meadow and friends) with glowing
  glyphs, locked tiles showing a lock glyph on a dimmed stone, unlocked tiles "popping" in.
- "Your places" renders development as living stages — dormant/growing/flourished glyphs
  (seed, sprout, tree) derived from what the child actually played — never as a percentage bar.
- The map shell, resource bar (`stars / points / diamonds / gifts`), and place cards all use
  rounded `radii.pill`/`radii.xl` glow cards over the atmospheric gradients from `src/theme/glow.ts`.

Nothing on the surface is rendered from a table: every number is a *state of the world* (what the
child has done), derived by pure functions in `src/world` and `src/progression`, which is why the
page can look like a living world without storing any presentation data.

## 3. Motion is storybook animation, not dashboard feedback

All motion lives under `src/motion/` and is a small vocabulary of physical primitives —
`Pop`, `Reveal`, `Pulse`, `Float`, `Shake` — composed onto storybook beats:

- The mascot rides the current node; the current node is ringed in gold and pulses.
- New world tiles pop in as they are placed (the pop is derived from `unlockedOnMount`, so a
  relaunch does not re-animate everything like a dashboard refresh).
- Celebrations (`FlowerBurst`, `ConfettiBurst`, `CelebrationOverlay` via `buildCelebrationPlan`)
  layer on success moments in the game engine.
- Every primitive reads `useReduceMotion` (`src/motion/reduce-motion.tsx`), so preferring reduced
  motion collapses the choreography to static state without losing information (8.3).

The absence of motion is itself a direction statement: moods like a gated node do not animate, they
*dim* and *explain*, which keeps the animation tied to achievement rather than to navigation.

## 4. Non-colour signalling is the signal, colour only decorates

Group 8.2 locked this in and the surfaces were already built that way:

- Adventure node states carry text captions ("Level N · Play now", "· Unlock with a reward",
  "· Locked", "All N levels done") written *from* `levelAccess` in `world.tsx`, plus the lock glyph
  `adventure-badge-<id>` exposing `accessibilityLabel` "(locked)" and `accessibilityState.disabled`.
- Done games carry a check badge (`adventure-done-<id>`); completed places move seed → sprout → tree.
- World map tiles show either the place glyph or a lock glyph, and the caption "N of M placed" is
  text, not a progress bar tint.

A screen branch is on the `levelAccess` / `isLocked` value, never on a colour or on parsing a label
string, so a reword or re-tint cannot silently change which node is playable.

## 5. The dashboard test is structural, not stylistic

A surface "reads as a dashboard" when it exists to *report* or *manage*. Sproutoria's child
surfaces never do:

- WORLD derives, but its job is to invite play: the play route is the next action on every node.
- DISCOVER sells a choice ("Start at level N") with per-game cards and recommendations
  (`recommendation-note`), not a report.
- ME is the child's own page — identity, mastery, and what they made — and its lifecycle sections
  (games, achievements, skills, quests, teach-back, workshop, museum) are framed as narrative cards,
  with GameTopBar separators instead of a tabular report.
- The one genuinely reporting surface, the parent dashboard (`src/dashboard/` + `app/parent.tsx`),
  is deliberately a different visual system: neutral surfaces, smaller radii, no motion primitives,
  and explicit "+ child / manage" chrome. The child stays storybook; the parent stays calm. The
  two visual languages prove the direction is a choice, not an accident.

## Concretely, the tokens and primitives behind the direction

- `src/theme/brand.ts`: `Sproutoria`, seed glyph, wordmark — the single visible-brand source.
- `src/theme/palette.ts`: game world palette sampled from the golden UI reference.
- `src/theme/colors.ts`: semantic surface/text roles + world stage/loop/lock tokens tied to skills
  derived from play.
- `src/theme/glow.ts`: `glowStyle` and `hexToRgba` edge-glow treatment used across map shell, tiles,
  node badges, and cards.
- `src/theme/radii.ts` / `spacing.ts`: pill radii and generous spacing (storybook, not grid-dense).
- `src/motion/`: `Pop`, `Reveal`, `Pulse`, `Float`, `Shake`, `CharacterSprite`, celebration plan,
  and the `ReduceMotionContext` that honours `prefers-reduced-motion`.
- `src/game-ui/AdventurePath.tsx` + `src/components/WorldMap.tsx`: the winding trail and animated
  tile world.
- `src/world/world.ts` + `src/progression/levelGate.ts`: the pure derivation that lets the world be
  a story of progress instead of a store of presentation state.

Any future surface change should be checked against this reference the same way the brand tests
check the name: if the change adds a dashboard-tell (dense data grid on the child side, a new
saturated data colour on the world palette, or a progress-bar where the storybook would use a stage),
it is a direction regression and should be reconsidered.