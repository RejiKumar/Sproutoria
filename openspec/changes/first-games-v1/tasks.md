## Stage 07: first-games-v1

- [x] 1.1 Author the five seed games in `src/data/bundled/content-pack.json` — `monster-count` (numeracy), `pattern-builder` (logic), `memory-garden` (logic), `word-adventure` (reading), `science-lab` (science) — two levels each, at least three questions per level, `options[0]` correct for pick-one, full-set for pick-many, canonical order for sequence, canonical pairs for match
- [x] 1.2 Declare rewards per level spanning collectible/badge/currency kinds; reference them via `level.rewardIds`
- [x] 1.3 Bump `meta.version` to `0.1.0` and `packName` to `wondersprout-seed-v1`; keep `schemaVersion: 1` and all other meta fields
- [x] 1.4 Confirm `validateContentPack` passes on the bundled pack and the pack carries exactly the five games with their intended skills

## 2. Display Ordering

- [x] 2.1 Implement `src/game/display.ts` with a pure, deterministic `displayOptions(question, index)` (seed from question id + index; stable permutation via LCG + Fisher–Yates; degenerate sets returned unchanged)
- [x] 2.2 Wire `GameScreen` to use `displayOptions` for option layout only (rule evaluation untouched)
- [x] 2.3 Unit-test determinism: same id+index → same order; different index (≥3 options) → different order; exact option set preserved; degenerate (<2 options / open) unchanged

## 3. Tests & Gates

- [x] 3.1 Update `src/data/__tests__/bundled.test.ts` for the seeded pack (version `0.1.0`, packName, five games, validation ok)
- [x] 3.2 Add `src/game/__tests__/seed-games.test.ts`: per-game play-through (full-correct → complete, full score, accuracy 1, rewards resolved) and one partially-correct run (score/accuracy drop, session completes)
- [x] 3.3 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`, `npm run validate:env -- qa`; fix all findings
- [x] 3.4 Update README with the Stage 07 first-games description; cross-check every spec scenario and record acceptance evidence (`acceptance-evidence.md`)

## 4. Acceptance Verification

- [x] 4.1 Confirm no later-stage scope was introduced (no game-selection/world-building UI, no progression persistence, no Firestore, no AI calls, no new assets/fonts/deps/env vars)
- [x] 4.2 Confirm git status reflects only Stage 07 changes on `qa`, prod untouched