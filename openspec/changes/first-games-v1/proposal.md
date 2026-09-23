# Proposal: first-games-v1

## Why

Stage 06 delivered the data-driven game engine and a single generic play screen, but the bundled
content pack is still the Stage 01 placeholder (`version 0.0.0`, zero games). Nothing is actually
playable yet. This stage authorizes the **first five games** — Monster Count, Pattern Builder,
Memory Garden, Word Adventure, and Science Lab — as pure content data that already-proven engine
renders and plays without any per-game code. It also removes the obvious "correct answer is always
first" tell surfaced by the Stage 06 question contract, using a deterministic display ordering
helper that keeps the engine contract untouched.

## What Changes

- Author real seed content in `src/data/bundled/content-pack.json`:
  - five games, one per `GameKind` (`monster-count`, `pattern-builder`, `memory-garden`,
    `word-adventure`, `science-lab`), each mapped to its stage-defined skill(s);
  - 2 levels per game, each level ordering 3 data-driven questions; each level declaring rewards;
  - rewards spanning all three `RewardKind`s (collectible, badge, currency);
  - questions use only the engine's supported kinds — pick-one, pick-many, sequence, match, open —
    with `options[0]` correct per the rule contract, and 1+ options for every non-open question.
- Bump the pack `meta.version` (`0.0.0 → 0.1.0`) and `packName`
  (`wondersprout-placeholder → wondersprout-seed-v1`).
- Add `src/game/display.ts`: a deterministic, seed-stable display-order helper (`displayOptions`)
  applied by `GameScreen` to non-open option kinds so the correct answer is never visually pinned to
  the first slot, while `evaluateAnswer` still reads the content-model `options`. No engine changes.
- Tests: update `bundled.test.ts` for the seeded pack; add a `seed-games` suite that plays every
  authored game start→complete through the engine (correct play yields full score; the five games,
  their skills, and their declared rewards resolve), plus `display` determinism tests.
- Play and World tabs need no code changes — they already render whatever games the pack carries.

## Capabilities

### New Capabilities
- `first-games` — five playable, data-driven seed games (Monster Count, Pattern Builder, Memory
  Garden, Word Adventure, Science Lab) delivered through the Stage 06 engine and generic screen.

### Modified Capabilities
- `game-engine` (display-only) — `GameScreen` now renders answer options in a deterministic,
  seed-stable display order via `src/game/display.ts`; rule evaluation is unchanged.

## Impact

- **Code**: `src/data/bundled/content-pack.json` (seed content, version bump), new
  `src/game/display.ts`, `GameScreen.tsx` uses `displayOptions`, tests updated/added.
- **APIs**: engine public API gains `displayOptions` (pure, no model change). Content-model types
  unchanged. No Firestore, no network, no new backend, no AI calls, no new dependencies, no new
  assets or env vars.
- **Docs**: `README.md` Stage 07 section, `design.md`, `tasks.md`, `acceptance-evidence.md`;
  `openspec validate first-games-v1 --type change` must pass.
- **Out of scope (future stages)**: world-building/game-selection UI (08), progression & reward
  persistence (09), child profile (10), parent dashboard (11), offline sync (12).