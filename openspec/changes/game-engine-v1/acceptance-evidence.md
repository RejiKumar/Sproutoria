## Acceptance Evidence — game-engine-v1

Cross-check of every scenario in the `game-engine` delta spec against the implemented code.

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Generic data-driven rendering — any valid game renders without a dedicated screen | `app/play/[gameId].tsx` + `src/components/GameScreen.tsx` render any `GameDefinition` whose id exists in the pack; no per-kind screens exist. Play tab + World tab link only when games exist. |
| Malformed pack cannot reach the engine | Route requires `useContentPack()` success and a `findGame(pack, gameId)` match before calling `startSession`; `BundledContentProvider` validated the pack at construction (`validateContentPack`). `play-route.test.tsx` covers error+retry (pack failure) and empty state (unknown id). |
| Session lifecycle (idle/active/complete) | `src/game/session.ts` `createGameSession` (active on first question; complete immediately for zero-question levels), `answerCurrentQuestion` (advance/completed). Tests in `session.test.ts` (start, advance, complete, throws-when-idle). |
| Session completes on final question with result | `answerCurrentQuestion` returns `result: SessionResult` only when finished; `scoring.ts` `computeSessionResult` emits score/accuracy/attempt summaries. Tested (score 100, accuracy 1). |
| Question answering & kind rules | `src/game/rules.ts` `evaluateAnswer` covers all five `QuestionKind`s; correct/incorrect advance without crashing; `pick-one` <2 options is rejected upstream by `validateContentPack` (tested in `validate.test.ts`). |
| Scoring reflects correctness & timing; no persistence | `computeAttemptScore` (100 correct / 50 overtime / 0 wrong), `computeAccuracy`. Results returned to caller only — nothing written to any store (no Firestore import anywhere in `src/game/`, store is non-persisted Zustand). |
| Timing non-total | `timing.ts` `createTiming` computes elapsed/remaining and `overtime` flag; `answerCurrentQuestion` marks `attempt.overtime` but still accepts the answer and advances. |
| Reward resolution declared/empty; no persistence | `rewards.ts` `resolveRewards(level, pack)` returns declared `RewardDefinition[]` (by `level.rewardIds`) in pack order, `[]` when undeclared. Requires an additive optional `rewardIds?: string[]` on `LevelDefinition` + validator reference check (levels→rewards). Resolved into session at start; returned in the completed result only. |
| Loading / empty / error / retry states | `GameScreen` shows `LoadingState`/`EmptyState`/`ErrorState` (reusing `state-views.tsx`); route maps pack pending → loading, pack failure → error+retry (`refetch`), unknown game → "Game not available" empty, no session/no question → empty states. Tested in `GameScreen.test.tsx` + `play-route.test.tsx`. |
| Generic screen proves acceptance with a full play-through | `GameScreen.test.tsx` renders the question, submits a pick-one answer, and summarizes a completed session with "Play again" (total 26 suites / 142 tests passing). |

### Additive model change (within this stage)
- `LevelDefinition` gains optional `rewardIds?: string[]`; `validateContentPack` now checks levels→rewards references (`validate.test.ts`: reject unknown reward, accept known reward). This is data-only and keeps all existing packs valid (field optional).

### Gates & scope
- `npm run typecheck` — clean. `npm run lint` — clean (0 errors/0 warnings). `npm run format:check` — clean. `npm test` — 26 suites / 142 tests pass. `npx expo-doctor` — 21/21. `npm run validate:env -- qa` — OK. `npx expo export --platform android` — success (typed routes regenerated including `/play/[gameId]`).
- Engine is pure/functional (`src/game/` has no React/Firestore/network imports); the only store is a non-persisted in-memory Zustand slice.
- No new dependencies, no env changes, no new assets/fonts, no AI calls, no Firestore reads/writes, no later-stage game/world/progression scope.