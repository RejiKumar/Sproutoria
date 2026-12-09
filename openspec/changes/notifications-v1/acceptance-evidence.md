## Acceptance Evidence — notifications-v1

Cross-check of every scenario in the `notifications` spec against the implemented code, plus gate
results.

### `notifications` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Inert notification service seam — `requestPermission`/`schedule`/`cancelAll` with unavailable default | `src/notifications/service.ts`: `NotificationService` interface + `NoopNotificationService` (`available=false`, permission `unavailable`, schedule/cancel `unavailable`, no native import, no network). Test: `src/notifications/__tests__/service.test.ts` (`creates the inert noop service by default`, `stays inert even when the enable flag is set`). |
| — test-only injection seam | `setNotificationServiceForTesting(service \| null)` swaps the module-level active service; consumers read it via `getNotificationService()`. Test: `exposes the active service and resets through the testing seam` (fake available service drives `schedule`/`cancelAll`). |
| Persistent, opt-in parent preferences — defaults off, validation, normalization | `src/notifications/preferences.ts`: defaults `{ enabled: false, weeklySummaryDay: 0, weeklySummaryTime: '18:00' }`; `validatePreferences` rejects non-boolean `enabled`, out-of-range day, malformed `HH:mm`; `normalizePreferences` folds invalid input to defaults. `src/notifications/store.ts` persists to AsyncStorage (`wondersprout/notifications/v1`, parent-scoped, merge-normalizing). Tests: `preferences.test.ts` (defaults, valid accept, three-errors reject, non-object reject, corrupt-fold) and `store.test.ts` (off defaults, actions persist, rehydration normalization). |
| Conservative-frequency policy — `nextScheduleAt` null when disabled/invalid, at most once per week | `src/notifications/policy.ts`: disabled, out-of-range day, or malformed time → `null`; otherwise next strict future `[day][time]` with week-boundary rollover; the suite asserts consecutive occurrences stay within a 7-day window. Tests: `policy.test.ts` (`returns null when disabled`, `returns null for an out-of-range day or malformed time`, current-week, same-day-ahead, exact-time rollover, later-same-day rollover, `always schedules at most one occurrence`). |
| — stable, non-manipulative copy + deep link | `summaryNotification(prefs, counts)` → `{ id, kind, title: 'Weekly progress summary', body (neutral, no streaks/nudges), data: { route: '/parent' } }`; null for invalid prefs or childCount < 1. `routeForKind('weekly-parent-summary')` → `/parent`. Tests: `builds stable, neutral copy with a parent deep link`, `pluralises the body for multiple children`, `returns null for invalid preferences or an invalid child count`. |
| Parent reminders card behind the parent gate — unavailable note, controls only when available | `src/components/parent-reminders.tsx` (mounted in `app/parent.tsx` inside `ParentGate`, `testID="parent-reminders"`). Tests: `src/components/__tests__/parent-reminders.test.tsx` (`shows the unavailable note and no controls when ... noop is active`, `shows the toggle and, once enabled, day/time controls when a service is available`, `persists the chosen day and hour to the preference store`, `toggles reminders back off`). |

### Design constraints honoured

- Zero new runtime deps/SDKs/network/cost — `NoopNotificationService` is a pure in-memory stub;
  `createNotificationService()` stays a no-op seam until the native provider lands in a credentialed
  release.
- Firebase stays inert; the notifications domain consumes only its own preferences/copy — no
  Firestore, no token registration, no server sender (Cloud Functions stays unused, per cost
  guardrails).
- Preferences are parent-level and persisted only on-device; nothing is stored per child profile.
- Startup stays network-free; nothing runs at ordinary cold start.

### Gates

| Gate | Result |
| ---- | ------ |
| `npm run typecheck` | pass |
| `npm run lint` | pass (0 problems) |
| `npm run format:check` | pass |
| `npm test` | 75 suites / 423 tests pass |
| `npx expo-doctor` | 21/21 checks pass |
| `npm run validate:env -- qa` | OK (label=qa) |
| `npx openspec validate notifications-v1 --type change` | pass |
| New runtime deps / services | none |
| Cost guardrails | unchanged — Spark free tier, no paid services, no network at startup, no Cloud Functions |
| Domain layering | `src/notifications/*` is self-contained (preferences/policy/service/store); UI lives only in the parent-gated reminders card; no child-facing surface references notifications