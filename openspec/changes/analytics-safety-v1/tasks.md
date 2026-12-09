## Stage 18: analytics-safety-v1

## 1. Analytics pipeline

- [x] 1.1 `src/analytics/service.ts`: `AnalyticsService` (`setEnabled`, `logEvent`, `available`),
  `NoopAnalyticsService`, `createAnalyticsService()` keyed from `EXPO_PUBLIC_ANALYTICS_ENABLED`,
  `setAnalyticsServiceForTesting()`
- [x] 1.2 `src/analytics/events.ts`: event + param allowlists, `sanitizeEvent(name, params)` dropping
  unknown events and disallowed keys/values
- [x] 1.3 `src/analytics/track.ts`: `trackEvent(name, params)` gated on env flag + available service +
  persisted `analyticsOptIn`; `src/analytics/index.ts` barrel

## 2. Privacy center

- [x] 2.1 `src/privacy/store.ts`: persisted `privacy` store (`wondersprout/privacy/v1`) with
  `analyticsOptIn` (default false) + `setAnalyticsOptIn`
- [x] 2.2 `src/privacy/erase.ts`: `EraseService` seam, default eraser (AsyncStorage.clear + guarded
  `deleteDatabaseAsync`), `eraseLocalData(confirm)` → `erased | unavailable | failed | cancelled`,
  `setEraserForTesting()`
- [x] 2.3 `src/components/privacy-center.tsx`: data inventory, analytics opt-in toggle,
  confirm-to-erase flow; mounted in `app/parent.tsx` behind the parent gate
- [x] 2.4 `src/privacy/index.ts` barrel

## 3. Safety

- [x] 3.1 `src/safety/appCheck.ts`: `AppCheckProvider` (`available`, `getToken`), `NoopAppCheck`,
  `createAppCheckProvider()` keyed from `EXPO_PUBLIC_APP_CHECK_ENABLED`,
  `setAppCheckProviderForTesting()`
- [x] 3.2 `src/safety/contentSafety.ts`: pure `reviewContentForChildSafety(pack)` scanning
  child-facing strings for banned terms, external URLs, and monetization/promo words → ordered
  findings + `ok`
- [x] 3.3 `src/components/content-safety.tsx`: parent-area "Content safety review" summary
  (passed / N findings) over the bundled pack; mounted in `app/parent.tsx`
- [x] 3.4 `firestore.rules`: least-privilege template — only `parents/{uid}`
  accessible with `request.auth.uid == uid`; all else denied
- [x] 3.5 `src/safety/index.ts` barrel

## 4. Tests

- [x] 4.1 `src/analytics/__tests__/service.test.ts` (inert default, env key, testing seam)
- [x] 4.2 `src/analytics/__tests__/track.test.ts` (opt-in gating, allowlist sanitization, PII drop)
- [x] 4.3 `src/privacy/__tests__/store.test.ts` (defaults, persistence, normalization)
- [x] 4.4 `src/privacy/__tests__/erase.test.ts` (confirmation gate, result paths, injected eraser)
- [x] 4.5 `src/safety/__tests__/appCheck.test.ts` (inert default, env key, testing seam)
- [x] 4.6 `src/safety/__tests__/contentSafety.test.ts` (clean pack ok, banned term, URL, promo words
  with field paths)
- [x] 4.7 `src/components/__tests__/privacy-center.test.tsx` (toggle persists, erase confirm flow)
- [x] 4.8 `src/components/__tests__/content-safety.test.tsx` (passed / findings states)

## 5. Gates + evidence

- [x] 5.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`,
  `npm run validate:env -- qa` — all green
- [x] 5.2 `npx openspec validate analytics-safety-v1 --type change` passes; `acceptance-evidence.md`
  cross-checks every spec scenario
- [x] 5.3 No new runtime deps/services; no network; no child data in analytics; `.env.example`
  documents `EXPO_PUBLIC_APP_CHECK_ENABLED` (+ existing analytics flag)

## 6. Acceptance

- [x] 6.1 Confirm by test: inert analytics/app-check seams, opt-in gating, PII sanitization, privacy
  store persistence, erase confirmation + result paths, child-safety findings, parent-area summary
- [x] 6.2 Confirm git status contains only Stage 18 changes on `qa`; `prod` untouched