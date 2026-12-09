# Proposal: world-building-v1

## Why

Stages 05–07 shipped the content model, the reusable game engine, and five playable seed games
whose completed levels resolve rewards (collectibles, badges, currency). But reward resolution is
currently ephemeral — a `SessionResult` is delivered to the play screen and then discarded. The
roadmap's Stage 08 acceptance criterion is "gameplay rewards visibly change the child's world": the
World tab must become a placeable map of zones and items where earned rewards unlock and place
items, with visual feedback and a clear sense of construction. This stage makes the child's world a
data-driven, reward-reactive destination without adding persistence (that is Stage 09 progression).

## What Changes

- **World content** in `src/data/bundled/content-pack.json`: author one showcase world with
  several zones and a set of placeable items, a subset linked by reward to unlock when the child
  earns that reward mid-session. Bump `meta.version` to `0.2.0` / `packName:
  wondersprout-seed-v2`.
- **Additive model fields**: `WorldItemDefinition` gains optional `zone` (zone key), `emblem`
  (display glyph), and `unlockRewardId` (the reward that places/unlocks this item) — additive,
  optional, and validated (items→rewards reference check) so every existing pack stays valid.
- **Pure world logic** `src/world/`: `zonesForWorld`, `itemsByZone`, and `buildWorldState`
  computing per-zone items with locked/unlocked state, unlocked counts, and ordering from pack data
  plus a collected-reward set — unit-testable, no React/Firestore.
- **In-memory world store** `src/state/worldStore.ts`: a non-persisted Zustand slice holding the
  reward ids collected during the app run. The play route records each completed level's resolved
  rewards into it; the World tab renders items from it. No persistence — restarting the app resets
  the world (Stage 09 owns persistence).
- **WorldMap component** `src/components/WorldMap.tsx`: zone sections with item tiles — locked
  items render dimmed/emblem-"?", unlocked items render their emblem with the accent color — plus a
  "M of N placed" progress line. Loading/empty/error/retry behavior is preserved on the World tab.
- **Correctness fix**: `QuestionOptions` is now keyed by `question.id` so selection state resets
  when the session advances (previously local picked/text state could leak across questions in a
  multi-question session).

## Capabilities

### New Capabilities
- `world-building` — a data-driven child world map with zones, placeable/reward-unlockable items,
  in-memory collected-reward state, and visual feedback that gameplay rewards visibly change.

### Modified Capabilities
- `content-model` (additive) — `WorldItemDefinition` optionally declares `zone`, `emblem`, and
  `unlockRewardId`; validator now checks items→rewards references.
- `game-engine` (fix) — question options state resets per question id.
- `first-games` (data) — the seed pack carries a world and its zones/items.

## Impact

- **Code**: `src/world/` (+ tests), `src/state/worldStore.ts` (+ tests), `src/components/WorldMap.tsx`
  (+ tests), `app/(tabs)/world.tsx` rework, `app/play/[gameId].tsx` records completed rewards,
  `GameScreen.tsx` key fix, `content.ts`/`validate.ts` item fields + validator check (+ tests),
  `content-pack.json` (world/items + version bump).
- **APIs**: `@/data` unchanged in shape; engine/store gains the world store slice and world helpers
  via `@/world`. No new dependencies, no Firestore, no network, no AI calls, no new assets/env.
- **Docs**: `README.md` Stage 08 section, `design.md`, `tasks.md`, `acceptance-evidence.md`;
  `openspec validate world-building-v1 --type change` must pass.
- **Out of scope (future stages)**: progression & reward persistence (09), child profile (10),
  parent dashboard (11), offline sync (12).