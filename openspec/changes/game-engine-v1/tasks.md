## 1. Engine Core Types

- [x] 1.1 Create `src/game/types.ts` with runtime types: `PlaySessionState`, `PlaySession`, `QuestionAttempt`, `AnswerEvaluation`, `SessionResult`, `TimingSnapshot`, `SubmittedAnswer`, `SessionInput`, and `DEFAULT_QUESTION_SECONDS`
- [x] 1.2 Create `src/game/index.ts` re-exporting the engine public API (types, rules, session, scoring, timing, rewards, content)

## 2. Rules Evaluation

- [x] 2.1 Implement `src/game/rules.ts` with `evaluateAnswer(question, answer)` handling `pick-one` (exact single match), `pick-many` (set compare), `sequence` (ordered compare), `match` (orientation-independent pair compare), and `open` (any non-empty text accepted, flagged manual)
- [x] 2.2 Unit-test rules for every question kind (correct/incorrect/order/extra-option edge cases)

## 3. Session Lifecycle

- [x] 3.1 Implement `src/game/session.ts` with pure functions: `createGameSession(input, now)`, `answerCurrentQuestion(session, answer, now)`, `getActiveQuestion`, `isSessionComplete`; completion returns `SessionResult`; no timer side effects
- [x] 3.2 Unit-test lifecycle: start → active on first question, correct/incorrect answers recorded, advance through all questions, complete on final answer with score/accuracy and declared/empty rewards
- [x] 3.3 Unit-test that a game/level with zero questions completes immediately with an empty result (no crash)

## 4. Scoring, Timing, Rewards

- [x] 4.1 Implement `src/game/scoring.ts` — `computeAttemptScore` (full/half/overtime/incorrect), `computeAccuracy`, `computeSessionResult` with score + accuracy
- [x] 4.2 Implement `src/game/timing.ts` — `createTiming(startedAt, limitSeconds, now)` with elapsed/remaining/`isOvertime`; non-total (overtime still answerable)
- [x] 4.3 Implement `src/game/rewards.ts` — `resolveRewards(level, pack)` returning declared `RewardDefinition[]` in pack order, empty when none declared
- [x] 4.4 Unit-test scoring (all-correct/mixed accuracy/overtime-included), timing (elapsed vs remaining, overtime boundary), and reward resolution (declared and empty)

## 5. Session Store

- [x] 5.1 Create `src/state/playSessionStore.ts` Zustand slice holding `{ session }` with `startSession`, `submitAnswer`, `done`; non-persisted, delegates to pure `session.ts`
- [x] 5.2 Unit-test the store slice transitions (start/answer/complete/reset)

## 6. Generic Screen + Route

- [x] 6.1 Create `src/components/GameScreen.tsx` using the design system: loading/empty/error/retry states consistent with `state-views.tsx`, question presentation with options (from `QuestionDefinition.options`), verdict, and complete state summarizing score/accuracy — no game-kind awareness
- [x] 6.2 Create `app/play/[gameId].tsx` dynamic route: `useContentPack` → find `GameDefinition` by id → empty state if absent, error+retry if pack failed, otherwise start first-level session and render `GameScreen`
- [x] 6.3 Wire Play tab and World tab to link to `/play/[gameId]` only when a game exists (both keep their existing strings when games are empty)
- [x] 6.4 Component-test `GameScreen` empty/error/retry states and a full play-through of a minimal generic game (no per-game screen)

## 7. Validation Gate

- [x] 7.1 Confirm route refuses unknown game ids (empty state) and unloaded/unvalidated packs (error + retry); add test asserting those states and that a session only starts for a known, valid game

## 8. Quality Gates & Documentation

- [x] 8.1 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`, and `npm run validate:env -- qa`; fix all findings
- [x] 8.2 Update README with the Stage 06 game-engine description
- [x] 8.3 Cross-check every scenario in the `game-engine` spec against implementation and record acceptance evidence (`acceptance-evidence.md`)

## 9. Acceptance Verification

- [x] 9.1 Confirm no later-stage scope was introduced (no first-games content, world-building UI, progression/reward persistence, Firestore read/writes, AI calls, new assets/fonts, new dependencies, new env vars)
- [x] 9.2 Confirm git status reflects only Stage 06 changes on `qa`, prod untouched