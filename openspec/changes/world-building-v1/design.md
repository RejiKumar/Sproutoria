## Context

Stage 07 authored five seed games whose sessions resolve rewards, but the World tab is still a
static counter + game-card list and rewards vanish after a session ends. `WorldDefinition` and
`WorldItemDefinition` already exist in the content model (empty collections). Stage 08 makes the
World tab a real, data-driven map: zones with placeable items that unlock when the child earns the
matching reward during play — visible, in-memory construction with no persistence (Stage 09).

## Goals / Non-Goals

**Goals:**
- Author one showcase world with zones and reward-linked items in the seed pack (version bump).
- Additive `WorldItemDefinition` fields (`zone`, `emblem`, `unlockRewardId`) + validated items→rewards
  references, keeping the model additive and every existing pack valid.
- Pure `src/world/` helpers to derive per-zone item state (locked/unlocked, counts, ordering) from
  the pack and a collected-reward set.
- A non-persisted `worldStore` feeding the World tab; the play route records completed rewards.
- WorldMap renders zones + tiles with distinct locked/unlocked visuals and an "M of N placed"
  progress line; World tab keeps its loading/empty/error/retry behavior.
- Zero new dependencies, assets, infra, or env; fix the question-options state bleed on advance.

**Non-Goals:**
- No progression/reward persistence, no Firestore reads/writes, no child-profile linkage (Stage 09/10).
- No live world map canvas/Skia/Rive rendering — tiles are design-system presentational.
- No per-game/world customization screens, no characters/achievements wiring yet.

## Decisions

### 1. Content: one world, zones, and reward-linked items
Seed pack gains:
- `world-wondersprout` ("WonderSprout Grove").
- ~3 zones (e.g., meadow, garden, pond) represented as `zone` string keys on items; items carry
  `zone`, `name`, optional `emblem` glyph, and global order via the array order (orders stay
  pack-order, as `sortByOrder` isn't reused here — zones are displayed in first-seen pack order).
- A subset of items each link to one declared reward via `unlockRewardId` (e.g., a flower links to
  the Counting Buddy badge, a lamp to the Letter Gem, an orb to the Star Coins) so finishing a level
  visibly places that item; other items are pre-placed (no unlock link) to populate the map.
- `meta.version` → `0.2.0`, `packName` → `wondersprout-seed-v2`.
- Rationale: acceptance is "rewards visibly change the child's world" — a mix of pre-placed and
  reward-linked items makes the effect obvious without needing full authored progress data.

### 2. WorldItemDefinition grows additively (zone/emblem/unlockRewardId)
`WorldItemDefinition` gains three optional fields; the validator now rejects an `unlockRewardId`
that doesn't exist in `rewards` (mirroring the `level.rewardIds` check) and a `zone`/`emblem` that
is present but not a non-empty string (when present).
- Rationale: additive (existing packs valid), keeps gameplay data-driven, and matches the Stage 06
  rewardIds precedent. The `kind` string stays author-visible; `zone`/`emblem` are presentation/
  placement data the WorldMap reads.

### 3. Pure world helpers in `src/world/`
`src/world/world.ts`:
- `zonesForWorld(pack, worldId)` → ordered unique zone keys for a world.
- `itemsByZone(pack, worldId)` → map zone → items in pack order.
- `buildWorldState(pack, worldId, collectedRewardIds)` → `{ zones: [{ zone, items: [tile] }],
  placedCount, totalCount }` where each tile is `{ item, locked }` and `locked = unlockRewardId
  != null && !collectedRewardIds.includes(unlockRewardId)`.
- `rewardsUsedByWorld(pack, worldId)` → the reward ids referenced by the world's items (used by the
  store to know which collected rewards count toward placement).
Pure and dependency-free (types only from `@/data/model`), unit-tested without React.
- Rationale: identical to the Stage 06 engine pattern — test the derivation once, keep the screen
  dumb.

### 4. In-memory `worldStore` (Zustand, non-persisted)
`src/state/worldStore.ts`: `{ collectedRewardIds: string[], collectRewards(ids), hasReward(id) }`.
`collectRewards` unions new ids; the play route calls it with `result.rewarded` when a session
completes. No `persist` middleware; restart resets (Stage 09 owns persistence). This mirrors the
`playSessionStore` shape and keeps collected state out of components.
- Rationale: one place the World tab reads from; a completed pick-art evidence path without
  Firestore or file storage.

### 5. WorldMap component + World tab rework
`src/components/WorldMap.tsx` (presentational, design system only): takes `world` + `state` +
optional `onRetry`/error props; renders the world name, "M of N placed", and one card per zone with
tile badges — locked tiles show a muted `?` glyph (no emblem) at reduced opacity, unlocked tiles
show the item's `emblem` with the deterministic accent color. Trending: WorldMap is dumb; the World
tab selects `buildWorldState` from the pack + store.
The World tab keeps its loading/empty/error/retry structure: pending → `LoadingState`, error →
`ErrorState` (+retry), no world in pack → existing "Worlds are on their way" empty state, otherwise
render WorldMap then the existing game cards (still the play entry points).
- Rationale: the World tab stays the cold-path consumer exactly as Stage 05 intended, and the map is
  a reusable presentational component testable in isolation.

### 6. Records rewards on completion + key question options
- `app/play/[gameId].tsx` reads the result surfaced by `submitAnswer`; on completion it calls
  `collectRewards(result.rewarded.map(r => r.id))` after rendering, so the World tab reflects earned
  items when the child returns.
- `GameScreen.tsx` `QuestionOptions` is keyed by `question.id` so `picked`/`textAnswer` don't leak
  between questions in a multi-question session (latent Stage 07 bug found while exercising longer
  sessions).
- Unit tests: store transitions; a route-level test that completion calls `collectRewards`; a
  GameScreen test that options reset when the question changes.

## Risks / Trade-offs

- **"World" is a static seeded map this stage** → intended: authored content is the pipeline; richer
  visuals (Skia/Rive), characters, and achievements are later stages on the same shape.
- **Collected state is in-memory and resets on restart** → deliberate; Stage 09 persistence links
  to the child profile. WorldMap still proves the full reward→placement loop on-device.
- **Two sources of truth for placement (data + store)** → the store holds only *collected reward
  ids*; all placement derivation stays in the pure `buildWorldState`, so the model is unambiguous.
- **Item array order = display order** → acceptable for a fixed authored map; a future content
  stage can add explicit layout/positions field without changing this stage's derived contract.

## Migration Plan

Additive single-stage change on `qa`: model fields + validator rule, new `src/world/`,
`worldStore`, `WorldMap`, World tab rework, play-route reward recording, `GameScreen` key fix, and
pack authoring (version bump). Rollback = revert the commit; the World tab returns to its Stage 07
counter/list and rewards remain session-local.

## Open Questions

- None.