## Acceptance Evidence — analytics-safety-v1

Cross-check of every scenario in the `analytics-privacy-safety` spec against the implemented code,
plus gate results.

### `analytics-privacy-safety` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Inert, privacy-gated analytics pipeline — `AnalyticsService` (`setEnabled`, `logEvent`), noop default, `createAnalyticsService()` keyed off `EXPO_PUBLIC_ANALYTICS_ENABLED=true` yet still noop, `trackEvent` gated on env flag + available service + persisted opt-in | `src/analytics/service.ts`: `AnalyticsService` interface + `NoopAnalyticsService` (`available=false`, no-op `setEnabled`/`logEvent`, no SDK, no network); `createAnalyticsService()` returns the noop regardless of the flag; `setAnalyticsServiceForTesting()`. `src/analytics/track.ts`: `trackEvent` returns early unless the service is available, `isAnalyticsEnabledForBuild()` is true, and `selectAnalyticsOptIn(usePrivacyStore.getState())` is true; then logs the sanitized event. `EXPO_PUBLIC_ANALYTICS_ENABLED` documented in `.env.example`. Tests: `src/analytics/__tests__/service.test.ts`, `track.test.ts` (all gates and each dropped gate). |
| — Analytics stays inert by default | `service.test.ts` (`returns an inert no-op service by default`, `stays inert even when the feature flag is enabled`). |
| — Opt-in gates tracking | `track.test.ts` (`does not log without the parent opt-in`); opt-in default is false per `store.test.ts`. |
| Events and params are allowlisted (no child PII) — `sanitizeEvent` drops unknown names and any disallowed key/value type; no key can carry nickname/avatar/age/progression | `src/analytics/events.ts`: `EVENT_ALLOWLIST` (9 functional events), `PARAM_KEY_ALLOWLIST` (`env`, `result`, `count`, `version` — none can express a child's nickname, avatar, age band, or progression), scalar-only values. Tests: `events.test.ts` (unknown event rejected; `childNickname`/`email`/nested/array/bigint dropped). |
| — A PII-looking payload is sanitized | `track.test.ts` (`logs a sanitized event when every gate is open`) asserts `childNickname` and `email` absent from the logged params. |
| Parent privacy center — persisted `privacy` store (`wondersprout/privacy/v1`, parent-scoped), toggle persisting, confirm-then-erase via injectable `EraseService` (`erased | unavailable | failed`), default eraser clears AsyncStorage + `deleteDatabaseAsync` when available | `src/privacy/store.ts`: persist middleware on `wondersprout/privacy/v1`, `analyticsOptIn` default false, merge-normalizing rehydration. `src/privacy/erase.ts`: `EraseService`, `AppDataEraser` (AsyncStorage.clear + guarded `deleteDatabaseAsync`), `eraseLocalData(confirm)` → `cancelled` without confirmation, `setEraserForTesting()`. `src/components/privacy-center.tsx` mounted in `app/parent.tsx` behind `ParentGate` (`testID="privacy-center"`): inventory copy, opt-in toggle, erase confirm/result copy. |
| — Opt-in defaults off and persists | `store.test.ts` (`defaults analytics opt-in to off`, toggling persists); `privacy-center.test.tsx` (`toggles the analytics opt-in and persists it`). |
| — Erasure requires confirmation | `erase.test.ts` (`returns cancelled without confirmation and never touches the eraser`); `privacy-center.test.tsx` (`requires confirmation before erasing and reports success`, `cancels the erase flow without erasing`, `surfaces erase failures honestly`). |
| Inert App Check seam — `AppCheckProvider` (`available`, `getToken`), noop default resolves `unavailable`, `createAppCheckProvider()` keyed off `EXPO_PUBLIC_APP_CHECK_ENABLED`, test seam | `src/safety/appCheck.ts`: `NoopAppCheck` (`available=false`, async `getToken()` → `'unavailable'`); `createAppCheckProvider()` stays noop when the flag is on; `setAppCheckProviderForTesting()`. `EXPO_PUBLIC_APP_CHECK_ENABLED` documented in `.env.example`. Tests: `src/safety/__tests__/appCheck.test.ts`. |
| — App Check stays inert by default | `appCheck.test.ts` (`returns an inert provider by default`, `createAppCheckProvider stays inert even with the flag on`). |
| Child-safe content review — pure `reviewContentForChildSafety(pack)` scanning child-facing strings (names, prompts, options) for banned terms, external URLs, and monetization/promo words; deterministic ordered findings; `ok` false when any finding | `src/safety/contentSafety.ts`: scans skill/world/game/character/item/reward names + question prompts and options; `\b`-bounded banned terms (`BANNED_TERMS`), `URL_PATTERN`, `\b`-bounded `MONETIZATION_TERMS`, findings carry `field`/`value`/`reason`; ordered by iteration. Tests: `src/safety/__tests__/contentSafety.test.ts`. |
| — Clean content passes | `contentSafety.test.ts` (`passes a clean child-safe pack`, `survives packs with missing optional sections`). |
| — Unsafe copy is reported with its location | `contentSafety.test.ts` (banned term at `questions.q1.prompt`, URL at `games.g1.name`, monetization at `questions.q1.options[1]`, benign near-miss words not flagged). |
| Least-privilege Firestore rules source — only authenticated `parents/{uid}` writer with `request.auth.uid == uid`, everything else denied | `firestore.rules`: `match /parents/{uid}/{document=**} { allow read, write: if request.auth != null && request.auth.uid == uid; }` plus a catch-all deny; deployment/end-to-end tests deferred to the release stage. Excluded from Prettier via `.prettierignore`. |
| — Rules scope access to the owning parent | Rules source matches requirement verbatim; committed; reviewed by the stage author. |

### Design constraints honoured

- Zero new runtime deps/SDKs/network/cost — analytics, notifications, billing, and App Check all stay
  as inert in-memory stubs until the credentialed release wires the native providers.
- Firebase stays inert; App Check is a seam only; `firestore.rules` is a committed source of truth
  but no network writes happen from tests or startup.
- Analytics cannot express child PII: allowlisted keys (`env`, `result`, `count`, `version`) plus a
  swallowed-by-default pipeline; parent opt-in defaults off and persists per profile scope on-device.
- Erasure is parent-confirmed, on-device only, and surfaces honest failure states; child data never
  leaves the device beyond the parent's own signed-in account sync.
- Startup stays network-free; every new module is inert at cold start.

### Gates

| Gate | Result |
| ---- | ------ |
| `npm run typecheck` | pass |
| `npm run lint` | pass (0 problems) |
| `npm run format:check` | pass |
| `npm test` | 84 suites / 463 tests pass (incl. 40 new Stage 18 tests across `src/analytics`, `src/privacy`, `src/safety`) |
| `npx expo-doctor` | 21/21 checks pass |
| `npm run validate:env -- qa` | OK (label=qa) |
| `npx openspec validate analytics-safety-v1 --type change` | pass |
| New runtime deps / services | none |
| Cost guardrails | unchanged — Spark free tier, no paid services, no network at startup, no Cloud Functions |
| Domain layering | `src/analytics/*`, `src/privacy/*`, `src/safety/*` are self-contained; UI lives only in the parent-gated `PrivacyCenter` + `ContentSafetySummary` cards; no child-facing surface references analytics, privacy, or App Check