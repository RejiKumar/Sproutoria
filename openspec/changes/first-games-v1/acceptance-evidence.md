## Acceptance Evidence — first-games-v1

Cross-check of every scenario in the `first-games` delta spec against the implemented code.

| Scenario | Implementation evidence |
| -------- | ----------------------- |
| The pack carries exactly the five games with their skills | `content-pack.json` has `game-monster-count` (skill-numeracy), `game-pattern-builder` (skill-logic + skill-creativity), `game-memory-garden` (skill-logic), `game-word-adventure` (skill-reading), `game-science-lab` (skill-science). Asserted in `src/data/__tests__/bundled.test.ts` (`carries the five seed games...`). |
| Every game has ≥1 level, every level ≥1 question | Each game has two levels; each level references 3–5 question ids; all referenced questions exist (validator enforces). Seed-games suite asserts `questions.length > 0` per first level. |
| Each game completes through the engine with full score/accuracy | `src/game/__tests__/seed-games.test.ts` — `it.each(...)` plays every game start→complete answering correctly: `state === 'complete'`, attempts == question count, `score === questions.length * 100`, `accuracy === 1`, `rewarded == level.rewardIds`. |
| An incorrect answer lowers score/accuracy without breaking the session | Same suite's partial-correct test: first pick-one answered wrong → score 0 / accuracy 0, then remaining correct → completes at `(n-1)*100` / `(n-1)/n`. |
| The seed pack passes validation with version 0.1.0 | `BundledContentProvider.validate()` returns `{ ok: true, errors: [] }` (bundled.test.ts, seed-games.test.ts); `meta.version === '0.1.0'`, `packName === 'wondersprout-seed-v1'`, `schemaVersion === 1` (bundled.test.ts). |
| Display order is per-question stable but permuted across index | `src/game/__tests__/display.test.ts` — same id+index → identical arrays; across indices (≥3 options) some order differs; repeated up to 6 indices. |
| Display order preserves the option set and rule contract | Same suite asserts each returned order has the exact option length and equal set (no additions/removals). `evaluateAnswer` is untouched (no changes to rules.ts/session.ts/scoring.ts). |
| Degenerate sets render unchanged | display.test.ts: fewer-than-two options and `open` questions return options unchanged. |
| Five games render/play through the single generic screen | No new routes/screens/kind-components added; `GameScreen.tsx` already renders via `displayOptions`; `app/(tabs)/play.tsx` + `world.tsx` unchanged and list the new games automatically. Full `npm test` = 28 suites / 155 tests green. |

### Gates
- `npm run typecheck` — clean. `npm run lint` — clean (0 errors / 0 warnings).
- `npm run format:check` — clean. `npm test` — 28 suites / 155 tests pass.
- `npx expo-doctor` — 21/21. `npm run validate:env -- qa` — OK.
- `npx openspec validate first-games-v1 --type change` — valid.

### Scope
- Only additive content + a pure display helper + tests; no model/provider/env/dependency changes.
- No first-games UI beyond the existing generic screen, no progression persistence, no Firestore,
  no AI calls, no new assets/fonts, no new backend.