## 1. Content Model Types

- [x] 1.1 Create `src/data/model/content.ts` with the typed entity model: `ContentPackMeta`, `SkillDefinition`, `GameDefinition`, `WorldDefinition`, `LevelDefinition`, `QuestionDefinition`, `RewardDefinition`, `CharacterDefinition`, `WorldItemDefinition`, `AchievementDefinition`, `AssetDefinition`, aggregate `ContentPack`, and the stable enums as const sets (`SKILL_KEYS`, `GAME_KINDS`, `QUESTION_KINDS`, `REWARD_KINDS`, `ASSET_KINDS`)
- [x] 1.2 Define `SUPPORTED_SCHEMA_VERSION` and export all model types from `src/data/model/index.ts`; re-export the aggregate from `src/data/types/content.ts` so `@/data` imports keep working

## 2. Validation

- [x] 2.1 Create `src/data/model/validate.ts` with `ContentPackError`/`ContentPackValidationResult` and `validateContentPack(pack: unknown)`; checks: supported schemaVersion; non-empty meta fields; arrays present; globally unique ids across collections; referential integrity (games→skills, levels→games, levels→questions + matching game, questions→games/levels, items→worlds); pick-one questions require ≥2 options; assets require non-empty paths
- [x] 2.2 Export `validateContentPack` and result types from `src/data/model/index.ts`

## 3. Provider Boundary

- [x] 3.1 Extend `ContentProvider` with `readonly schemaVersion: number` and `validate(): ContentPackValidationResult`
- [x] 3.2 Update `BundledContentProvider` to hold the raw JSON, validate it at construction, expose `schemaVersion`/`validate()`, and serve the validated pack from `getContentPack()`

## 4. Bundled Pack & UI Consumption

- [x] 4.1 Re-author `src/data/bundled/content-pack.json` to the new schema (`schemaVersion: 1`, `version: "0.0.0"`, `locale: "en"`, five foundation skills seeded, all other collections empty)
- [x] 4.2 Update `app/(tabs)/world.tsx` to consume the new model (pending/error/empty states and strings preserved; non-empty branch reports skill/game counts)
- [x] 4.3 Grep for any remaining `challenges`/`ChallengeDefinition` references and remove or update them

## 5. Tests

- [x] 5.1 Add `src/data/model/__tests__/validate.test.ts`: valid pack passes; unsupported schemaVersion fails; missing meta fields fail; duplicate id (within and across collections) fails; dangling refs fail (game→skill, level→game, level→question, question→game/level, item→world); pick-one without ≥2 options fails; asset without path fails
- [x] 5.2 Update `src/data/__tests__/bundled.test.ts` and `src/data/__tests__/hooks.test.tsx` for the new pack shape and provider `validate()`

## 6. Quality Gates & Documentation

- [x] 6.1 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`, and `npm run validate:env -- qa`; fix all findings
- [ ] 6.2 Update README with the Stage 05 content-model description (entity list, validation, versioning)
- [ ] 6.3 Cross-check every scenario in the `content-model` spec against implementation and record acceptance evidence

## 7. Acceptance Verification

- [x] 7.1 Confirm no later-stage scope was introduced (no game engine, first-games content, world building, progression/rewards, content-management pipeline, Firestore reads/writes, new backend, AI calls, new assets/fonts)
- [x] 7.2 Confirm no new dependencies and no new environment variables
- [x] 7.3 Confirm git status reflects only Stage 05 changes on `qa`, prod untouched