## Acceptance Evidence — content-model-v1

Cross-check of every scenario in the `content-model` delta spec against the implemented code.

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Typed, versioned `ContentPack` with the full entity set | `src/data/model/content.ts` defines `ContentPack` with `meta` (`schemaVersion`, `version`, `packName`, `locale`) and the ten entity collections — `skills`, `worlds`, `games`, `levels`, `questions`, `rewards`, `characters`, `items`, `achievements`, `assets` — each typed with stable `id: string`. Facade: `src/data/model/index.ts` + `src/data/types/content.ts` + `src/data/index.ts` re-export everything through `@/data`. |
| A consumer reads a fully populated, typed content pack | `provider.getContentPack(): ContentPack` returns the strong-typed pack synchronously; `src/data/hooks.ts` `useContentPack()` serves it through the query layer. Tests: `bundled.test.ts` (reads collections), `hooks.test.tsx` (resolves schemaVersion 1 + skills array). |
| Content changes without UI code changing | Rendering code consumes the `ContentPack` types and counts (`skills`/`games` in `app/(tabs)/world.tsx`); content rows can be added/removed in `content-pack.json` with no screen edits as long as the pack stays valid per `validateContentPack`. |
| Content packs validate at runtime; typed errors, no crashes | `src/data/model/validate.ts` `validateContentPack(pack: unknown): { ok: true; errors: [] } \| { ok: false; errors: ContentPackError[] }` checks schemaVersion, meta fields, array collections, global id uniqueness, and references (games→skills, levels→games, levels→questions, questions→games/levels, items→worlds), plus pick-one options and asset paths. `src/data/model/__tests__/validate.test.ts` (15 cases) covers each failure mode. |
| Malformed pack rejected with per-error messages | Each check pushes `{ path, message }`; tests assert on exact paths/messages (e.g. `games.game-1.skillIds`, `Duplicate id in skills: skill-1.`, `references an unknown question q-missing`). |
| Well-formed pack passes | `basePack()` and the bundled snapshot return `{ ok: true, errors: [] }`; asserted in `validate.test.ts` and `bundled.test.ts`. |
| Bundled content validated at the provider boundary | `src/data/providers/ContentProvider.ts` exposes `readonly schemaVersion: number` + `validate()`; `BundledContentProvider` runs `validateContentPack` at construction and serves the validated pack. |
| Bundled snapshot is provably valid | `src/data/bundled/content-pack.json` re-authored to schemaVersion 1 (five foundation skills, empty remaining collections); `bundled.test.ts` asserts `provider.validate()` equals `{ ok: true, errors: [] }`. |
| Model stays behavior-neutral (no engine/world/progression/Firestore/AI) | `src/data/model/` contains only types + pure validation; no network, no state mutation, no Firestore import, no engine/authoring/progression logic (verified by file inventory; `git status` reflects only Stage 05 paths). |
| Offline synchronous access, no new dependency | Pack load is a synchronous JSON import (`BundledContentProvider`), no fetch; no new dependencies, no `.env`/Firebase changes; `npx expo-doctor` 21/21, `npm test` 133 suites / 1053 tests pass (as of the close-out). |

### Gates & scope
- `npm run typecheck` — clean. `npm run lint` — clean. `npm run format:check` — clean. `npm test` — 133 suites / 1053 tests pass. `npx expo-doctor` — 21/21. `npm run validate:env -- qa` — OK.
- `app/(tabs)/world.tsx` now derives `skillCount`/`gameCount` from the model; the empty branch keeps the Stage 03/04 "Worlds are on their way" string (games are empty this stage).
- Scope: no later-stage features (game engine, first-games content, world building, progression, content-management pipeline), no Firestore/network/env changes, no new assets/fonts (grep confirms no `challenges`/`ChallengeDefinition` remnants).