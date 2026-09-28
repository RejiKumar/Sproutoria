# Sproutoria: the living learning world

## Why

WonderSprout is a competent quiz app wearing a world as a hat. The child sees four tabs (Home, World,
Play, Progress), picks a game from a list, answers questions, and earns stars. The world is a
backdrop, not a consequence. Nothing they do changes it, nothing in the world sends them anywhere, and
"learning" is indistinguishable from "quiz" with a mascot.

Sproutoria is the same engine, content pipeline, and offline-first architecture, reorganised around one
idea: **the child's learning is the story, and the world remembers it.** A child explores a place, meets
a problem that needs a skill, solves it through play, sees *why* it worked, and watches their world
change. Learning is the narrative, not the interstitial.

This change is the product and architecture specification for that transformation. It is deliberately
large and deliberately early: it establishes the model, the navigation, and the first vertical slice, so
the following changes (adventure runtime, learning engine, creation/museum/quests, polish) each have a
stable spine to build on.

## What changes

### Brand

- The visible product name becomes **Sproutoria** everywhere a child or parent sees it.
- The tagline is **Learn. Explore. Create. Grow.**
- **Internal identifiers do not move**: the Android package stays `com.wondersprout.app`, the Firebase
  project stays `wondersprout-759a5`, and persisted storage keys keep their `wondersprout/` prefix.
  Renaming those would invalidate every installed build, every local database, and every parent's
  account for no user-visible gain. The name a child sees and the name on a device are allowed to
  differ, and here they deliberately do.

### Navigation

Child navigation becomes exactly three destinations: **WORLD**, **DISCOVER**, **ME**.

- **WORLD** is home. It is the living world: places the child has access to, what is growing there, and
  one obvious next thing to do.
- **DISCOVER** is the adventure journal: chapters, adventures, and what is newly unlocked.
- **ME** is the child: avatar, nickname, mastery, and the creations they have made.

This is a real reduction from four tabs to three, and it conflicts with the existing
`app-shell-navigation` requirement for a Home/World/Play/Progress shell. That requirement is superseded
here, deliberately: four tabs divided a single idea (go and learn) across three screens.

### The world becomes load-bearing

- Skills map to **places**: Number Village, Story Forest, Discovery Lab, Puzzle Peaks, Creation Garden.
  The mapping is content, not code.
- Learning in a skill **develops its place**. A place's state is derived deterministically from
  progression, so it cannot drift from the truth.
- Rewards **change the world** rather than incrementing a counter on a bar.

### Content model

Extends the existing `Skill -> Game -> Level -> Question` spine with
`Adventure -> Story -> Challenge stages -> Rewards -> World changes`, plus chapters, world locations,
knowledge artifacts, and creations. The existing hierarchy is **extended, never restructured**: every
existing question id, level, and game keeps working, and every previously bundled id is preserved.

### Levels and chapters

- Levels remain data-driven with **no encoded maximum**; 100 levels is authoring, not a code change
  (already delivered by `content-levels-gemini-v1`).
- Levels group into **chapters of ten with a finale**, so a 100-level game is ten chapters rather than
  one hundred buttons.

### Adventures

Cross-skill adventures run through a new **AdventureEngine that wraps the existing `GameEngine`**. The
game engine's mechanics (counting, matching, patterns, memory, words, reading, sorting, puzzles) become
*stages* inside an adventure. The game engine is not rewritten.

### Learning engine

A deterministic **learning engine** adds Skill DNA, per-subskill mastery, mistake patterns, targeted
review, and "why?" feedback with story consequences. It extends the existing adaptive-difficulty seam
rather than replacing it, and it stays deterministic: same inputs, same recommendation.

### Creation, museum, quests

Wonder Workshop (creation), a Knowledge Museum of earned artifacts, parent-confirmed real-world quests,
and a structured non-AI "Teach Sprout". These are the "Create" and "Grow" halves of the loop, and they
are the only features in this change that add new persistence.

## What does not change

- Expo + React Native + TypeScript, single codebase, Android-first. No rewrite, no new framework.
- SQLite-first offline play; Firebase remains the only backend and stays inert at ordinary startup.
- Purchases stay parent-only behind the parent gate. Rewards unlock levels; they are not purchases.
- Gemini remains a Node-only authoring tool. **No AI runs at runtime, and no child data ever reaches a
  model.**
- No new infrastructure, no new paid service, no second backend, no new network dependency.
- The existing `GameEngine` question evaluation, star bands, and XP formula are untouched.

## Impact

- Affected specs: `app-shell-navigation` (modified), `adaptive-difficulty` (modified), `child-experience`
  (modified), `design-tokens`, `design-components`, `content-model`, `world-building`, `progression-rewards`,
  plus new capabilities `brand-identity`, `adventure-content`, `adventure-engine`, `learning-engine`,
  `world-state`, `creation-and-museum`.
- Affected code: `app/(tabs)/*`, `app/_layout.tsx`, `src/theme/*`, `src/design-system/*`,
  `src/data/model/content.ts`, `src/data/model/validate.ts`, `src/world/*`, `src/adaptive/*`,
  `src/progression/*`, and new `src/adventure/*`, `src/learning/*`, `src/creation/*`.
- Migration: additive only. New pack fields are optional; old packs validate unchanged; persisted
  progression rows hydrate defensively through the existing `normaliseProgression`.
