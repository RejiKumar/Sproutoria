# Design: Sproutoria world and adventure architecture

## Context

The repository already has a working, tested, offline-first learning app: a generic `GameEngine` driven
by a validated `ContentPack`, SQLite persistence, idempotent progression, and a Node-only Gemini
authoring path. `content-levels-gemini-v1` just made levels data-driven and rewards idempotent.

The problem is not capability. It is that the product has no spine. Four tabs split one idea, the world
is decorative, and the child has no reason to care about anything except the next question.

Constraints that shaped every decision below:

- No rewrite, no new framework, no new backend, no runtime AI, no new paid service.
- Every existing content id must keep working. 101 bundled questions, 5 games, 60 levels.
- Persisted local data must keep hydrating.
- Child-facing surfaces stay free of monetization language (existing `analytics-privacy-safety` review).
- Android-first, and the physical device has no child profile, so new child-facing screens cannot be
  verified on hardware in this environment. Every new screen therefore needs deterministic unit
  coverage, and visual QA on device is an explicit follow-up rather than a gate that silently passes.

## Decisions

### Decision 1: The brand is a presentation-layer change only

**Decision.** Rename the visible product to Sproutoria. Keep `com.wondersprout.app`,
`wondersprout-759a5`, and every `wondersprout/` storage key.

**Rationale.** Renaming an Android package invalidates every installed build and the upgrade path.
Renaming a Firebase project orphans every parent's account and existing data. Neither is visible to a
child. The gain is cosmetic; the risk is total. The brand system is therefore introduced as a single
token source (`brand.ts`) so that "Sproutoria" appears in exactly one place and the rest of the app
reads it, making a future package rename a mechanical, isolated change if it is ever justified.

**Consequence.** `AGENTS.md`, `README.md`, and the roadmap filenames keep their historical names. New
code uses Sproutoria naming; unchanged identifiers keep theirs.

### Decision 2: Three tabs, not four

**Decision.** Child navigation is `WORLD / DISCOVER / ME`. The `app-shell-navigation` requirement for
Home/World/Play/Progress is superseded.

**Rationale.** Home, World, and Play were three views of one activity. A child asking "what do I do now"
should not have to guess which tab owns the answer. Collapsing the entry point into WORLD makes the
world the home surface, which is the whole point of the reframe. DISCOVER covers the browse/journey
need (chapters, adventures, what is new) that "Play" was implicitly serving, and ME absorbs profile and
creations.

**Consequence.** `app/(tabs)/` becomes `world.tsx`, `discover.tsx`, `me.tsx`. `progress.tsx` and the
`play` tab are removed as tabs; Progress remains reachable as a section of ME (parent-relevant summary)
and Play remains reachable as a route from an adventure stage. The parent gate route is untouched.

### Decision 3: Chapters of ten with a finale

**Decision.** `ChapterDefinition` groups ten consecutive levels of a game and carries a finale.

**Rationale.** The brief requires 100 levels to be supported without 100 buttons and asks for chapter
structure. Ten is small enough that a chapter is a session or two and large enough that a finale is
meaningful. Crucially, this is a **grouping view over the existing levels array**, not a new nesting
level that would require rewriting `questionsForLevel`, `levelsForGame`, and every unlock rule. A
chapter is derived from level orders, so the level list remains the single source of truth.

**Consequence.** `chapterForLevel(pack, gameId, order)` and `chaptersForGame(pack, gameId)` are pure
functions over existing data. A game with 12 levels yields two chapters: 1-10 and a short 11-12
chapter, which is exactly the desired behaviour for the current bundle.

### Decision 4: The AdventureEngine wraps the GameEngine; it does not replace it

**Decision.** `src/adventure/` owns story, stage sequencing, and transitions. Each stage delegates to
the existing `GameEngine` session mechanics.

**Rationale.** The game engine is the most tested code in the repo and encodes a subtle contract:
`evaluateAnswer` reads the answer from the option *ordering* (see `content-levels-gemini-v1` task 2.10a).
Rewriting it to support adventure stages would put that contract at risk for no gain. An adventure is
a *sequence of game sessions with narrative between them*, which is exactly a state machine over
`startSession` / `submitAnswer` / `done`.

**Consequence.** `AdventureRunner` is a pure reducer: `start -> stage-start -> awaiting-answers ->
stage-complete -> (next stage | finale) -> complete`. It never re-implements answer evaluation. A stage
references a game and level; the engine supplies the mechanics.

### Decision 5: Skill DNA is content, learning behaviour is deterministic code

**Decision.** `SkillDefinition` gains `dna` (subskills, misconception tags, and the canonical mistake
patterns). Mastery and review decisions are pure functions over progression + dna.

**Rationale** the child must never see the same question twice in a row because of a random seed, and a
parent must be able to explain why a level was recommended. That rules out a model and rules out
randomness. It also means the *content* of what a child is bad at is authored, while the *arithmetic*
of what to do about it is code. That split is the whole design: educators can author misconceptions
without writing TypeScript, and the engine stays testable.

**Consequence.** `skillMastery(pack, state, gameId)` and `targetedReview(...)` are pure and
deterministic. This **extends** `src/adaptive/recommend.ts` rather than replacing it; see the
reconciliation note below.

### Decision 6: World state is derived, never stored as truth

**Decision.** `buildWorldState(pack, state, worldId)` computes location development from progression.
Placement decisions are derived from `collectedRewardIds` and `rewardedUnlocks`.

**Rationale** the existing `progression-rewards` spec already made the World tab a consumer of
persisted progression and deleted the in-memory world store. Deriving world state keeps that property:
there is no second source of truth to drift. The cost is recomputation on render, which is trivial for
the current data sizes and is confined to one pure function.

**Consequence.** `src/world/world.ts` is extended, not replaced. `worldResources()` from
`content-levels-gemini-v1` remains the only read of reward totals.

### Decision 7: Level access states are explicit and total

**Decision.** `LevelAccess` gains `in-progress` and `mastered`, alongside the existing
`free | unlocked | gated | locked`.

**Rationale** a child who has played level 3 but not finished it should not see the same "Play now" as
one who has never opened it, and a mastered level should look different from an untouched one. The
existing four states cannot express either, which is why the World menu had to guess from captions.
Returning the state from one function also removes the caption-matching smell that
`content-levels-gemini-v1` had to work around.

**Consequence.** `levelAccess()` becomes total over the lifecycle. `recommendedLevel()` and
`nextPlayableLevel()` are unchanged in behaviour and keep their existing tests.

### Decision 8: The two recommendation functions are reconciled explicitly

**Context.** This is a real conflict discovered while reading the existing specs, and it must not be
papered over.

- `adaptive-difficulty` (spec) requires `recommendLevel(pack, state, gameId)` in `src/adaptive/recommend.ts`
  to follow the **mastery frontier**: the lowest-order *unlocked* level not yet *mastered*, or the
  highest-order unlocked level when all are mastered.
- `world-level-menu` (spec, from `content-levels-gemini-v1`) requires a per-game **current level** that is
  the first level not yet played, or the last level played.
- `content-levels-gemini-v1` then routed `app/play/[gameId].tsx` through `nextPlayableLevel()`, which is
  the *playable* level, ignoring the adaptive recommendation entirely.

So the app had a spec-mandated adaptive recommender that the play route had stopped calling.

**Decision.** Keep both, with distinct and non-overlapping meanings, and name them so the difference is
impossible to miss:

| Function | Question it answers | Rule |
| --- | --- | --- |
| `nextPlayableLevel(pack, state, gameId)` | "what does tapping Play start?" | first accessible unplayed level; else most recent accessible |
| `recommendLevel(pack, state, gameId)` | "what should this child practise next, considering mastery?" | lowest-order unlocked level not yet mastered; else highest-order unlocked |

`recommendedLevel(pack, state, gameId)` in `levelGate.ts` keeps its existing meaning (the next level to
play, plus the level the reward is working towards) and is the World menu's concern.

**Rationale** these genuinely answer different questions. A child who has played level 3 but keeps
failing it should be *sent back to level 3* (adaptive) while the menu *shows level 4 as the way forward*
(gate). Collapsing them into one function would either break the play route or silently drop the
mastery frontier that `adaptive-learning-v1` already built and tested.

**Consequence.** The play route uses `nextPlayableLevel` as its fallback. The adventure runner, which
is where "what should we practise" actually matters, calls `recommendLevel`. Both are pure and
independently tested. `world-level-menu`'s wording is aligned to `recommendedLevel` so the three specs
cannot be read as contradicting each other.

### Decision 9: Creation and quests are the only new persistence

**Decision.** Creations, museum artifacts, and quests get their own stores. Everything else derives from
progression.

**Rationale** a creation is genuinely new data a child produced; it cannot be derived from anything.
Everything else can. Keeping new persistence to exactly this one case keeps the storage surface small
and the hydration story simple.

**Consequence.** `src/creation/` follows the existing store pattern (SQLite first, parent-scoped or
child-scoped as appropriate) and hydrates defensively like `progressionRepository`.

### Decision 10: No runtime AI, and the boundary is tested, not documented

**Decision.** "Sproutoria uses AI" is expressed as AI *authoring* plus a deterministic *learning engine*.
A test asserts no app file imports the generation module or references the Gemini endpoint.

**Rationale** the child-safety requirements forbid personal data reaching a model, and a runtime model
would make the app non-deterministic, non-offline, and un-auditable. Expressing adaptivity as a pure
function is both safer and more testable. The boundary is enforced by
`scripts/__tests__/authoring.test.ts`, so it cannot rot.

## Risks

- **Scope.** This change is large. Mitigated by splitting into 9 ordered tasks groups and committing each
  stage locally; the spine lands first so later stages are additive.
- **Unverifiable on hardware.** No child profile exists on the connected device. New child-facing screens
  get deterministic unit coverage, and device visual QA is recorded as an explicit open item rather than
  assumed.
- **Regressing the tested game engine.** Mitigated by Decision 4: the engine is wrapped, not rewritten.
- **Spec drift.** `openspec/specs/` is empty because nothing was ever archived, so the 22 change specs
  are the live source of truth. This change records its conflicts explicitly (Decision 8, and the
  `app-shell-navigation` supersession in `proposal.md`) rather than assuming a clean baseline.

## Migration plan

1. Brand tokens and `brand.ts` (no behaviour change).
2. Navigation shell to WORLD/DISCOVER/ME, with the old tabs folded into their new homes.
3. Chapter and world-location model in the pack plus validator, all fields optional.
4. World state driven by the new locations.
5. Adventure content model and `AdventureRunner` over the existing engine.
6. Learning engine (Skill DNA, mastery, review, "why" feedback) extending `src/adaptive`.
7. Creation, museum, quests.
8. Accessibility, performance, and visual polish pass.

Every step is additive and independently shippable on `qa`.
