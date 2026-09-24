## Stage 17: notifications-v1

## 1. Preferences

- [x] 1.1 `src/notifications/preferences.ts`: `NotificationPreferences` (`enabled`,
  `weeklySummaryDay`, `weeklySummaryTime`), `defaultNotificationPreferences`, `validatePreferences`,
  `normalizePreferences`
- [x] 1.2 `src/notifications/store.ts`: zustand store persisted to AsyncStorage
  (`wondersprout/notifications/v1`), actions `setEnabled`, `setWeeklySummaryDay`,
  `setWeeklySummaryTime`; `src/notifications/index.ts` barrel

## 2. Policy engine

- [x] 2.1 `src/notifications/policy.ts`: `nextScheduleAt(prefs, now)` (null when disabled/invalid;
  next strict future occurrence; week-boundary rollover), `summaryNotification(prefs, counts)`,
  `routeForKind(kind)`, `NotificationRequest`/`NotificationSummary` types

## 3. Service seam

- [x] 3.1 `src/notifications/service.ts`: `NotificationService` interface, `NoopNotificationService`
  (permission `unavailable`, schedule/cancel `unavailable`, no SDK/network),
  `createNotificationService()` keyed from `EXPO_PUBLIC_NOTIFICATIONS_ENABLED`,
  `setNotificationServiceForTesting()` seam

## 4. UI wiring

- [x] 4.1 `src/components/parent-reminders.tsx`: unavailable note ("Notifications aren't available in
  this build yet.") + persistent day/hour controls when available; `testID="parent-reminders"`
- [x] 4.2 `app/parent.tsx`: mount `parent-reminders` inside the parent gate

## 5. Tests

- [x] 5.1 `src/notifications/__tests__/preferences.test.ts` (defaults, validation rejects, normalize
  folds corrupt values)
- [x] 5.2 `src/notifications/__tests__/policy.test.ts` (disabled/malformed → null, rollover,
  same-week, stable copy, deep-link route)
- [x] 5.3 `src/notifications/__tests__/service.test.ts` (noop default inert, create + testing seams)
- [x] 5.4 `src/notifications/__tests__/store.test.ts` (defaults, set actions persist, merge normalizes)
- [x] 5.5 `src/components/__tests__/parent-reminders.test.tsx` (unavailable note, available controls,
  preference persistence)

## 6. Gates + evidence

- [x] 6.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`,
  `npm run validate:env -- qa` — all green
- [x] 6.2 `npx openspec validate notifications-v1 --type change` passes; `acceptance-evidence.md`
  cross-checks every spec scenario
- [x] 6.3 No new runtime deps/services; no network; no child data stored; `.env.example` documents
  `EXPO_PUBLIC_NOTIFICATIONS_ENABLED`

## 7. Acceptance

- [x] 7.1 Confirm by test: inert default service, unavailable results, parent opt-in defaults,
  conservative cadence incl. week rollover, stable neutral copy, deep-link route, unavailable note,
  day/time controls, persistence
- [x] 7.2 Confirm git status contains only Stage 17 changes on `qa`; `prod` untouched