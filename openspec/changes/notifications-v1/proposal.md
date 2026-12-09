# Proposal: notifications-v1

## Why

WonderSprout has no notification surface: parents cannot opt in to any reminder, there is no
conservative-frequency policy, and there is no deep-link contract for where a notification should
take a parent. The bootstrap design deferred FCM native wiring to the stage that owns notifications,
and this stage is that owner — but real FCM server push cannot be validated without a credentialed
native release, App Check (Stage 18), and a trusted sender. This stage delivers the *product*
foundation that is fully testable and honest in QA, mirroring the Stage 16 billing pattern: an inert
notification service seam, persistent parent-level opt-in preferences, a pure conservative-frequency
policy engine with neutral copy and deep-link routes, and a parent-gated reminders card. Server-push
FCM becomes a credentials-gated release behind the seam, with zero network, zero SDK, and zero cost
in QA.

## What Changes

- **Inert notification service seam** (`src/notifications/service.ts`): a `NotificationService`
  interface (`requestPermission`, `schedule`, `cancelAll`). The only implementation is
  `NoopNotificationService`: `requestPermission` → `unavailable`, `schedule`/`cancelAll` →
  `unavailable`, no native module, no network. `createNotificationService()` honours
  `EXPO_PUBLIC_NOTIFICATIONS_ENABLED` (documented, default false); while the real `expo-notifications`
  provider is not yet shipped, the flag's effect is documented as a seam for the credentialed
  release. Tests inject a fake service through `setNotificationServiceForTesting()`.
- **Parent-level, persistent, opt-in preferences** (`src/notifications/store.ts` + `preferences.ts`):
  a zustand store persisted to AsyncStorage (same pattern as `src/state/preferencesStore.ts`),
  parent-scoped — never per child. Fields: `enabled` (default false), `weeklySummaryDay` (0–6,
  default Sunday), `weeklySummaryTime` (`HH:mm`, default 18:00). Validation and normalization on
  read; non-boolean/enum-invalid values fall back to defaults.
- **Pure notification policy engine** (`src/notifications/policy.ts`): `nextScheduleAt(prefs, now)`
  (disabled or malformed → `null`; otherwise the next strict future occurrence of the picked weekly
  day/time, rolling over the week boundary — at most one scheduled summary), `summaryNotification(
  prefs, counts)` producing a stable, non-manipulative weekly parent summary with a deep-link
  `data.route`, and `routeForKind` mapping notification kinds to Expo Router paths (`/parent`).
  Only one kind exists this stage; frequency is capped at one per week by construction.
- **Parent reminders card** (`src/components/parent-reminders.tsx`, mounted in `app/parent.tsx`
  inside the parent gate): shows an honest "Notifications aren't available in this build yet." note
  when the service is unavailable, and persistent day/time preference controls (weekday pills + a
  compact set of hour pills) that always render so preferences are ready for the releasing build.
- **Config/docs**: `.env.example` documents `EXPO_PUBLIC_NOTIFICATIONS_ENABLED=false`; README gains a
  Stage 17 section; OpenSpec change artifacts + acceptance evidence.

## Capabilities

### New Capabilities

- `notifications`: inert notification-service seam with a disabled default, persistent parent-level
  opt-in preferences, the conservative weekly-summary policy (cadence math, stable copy, deep-link
  route), and the parent-gated reminders card.

### Modified Capabilities

- None. Main specs directory (`openspec/specs/`) is still empty; this change carries delta specs.

## Impact

- **New source**: `src/notifications/` (preferences, policy, service, store, index + tests),
  `src/components/parent-reminders.tsx` (+ test).
- **Modified source**: `app/parent.tsx` (mount the reminders card), `.env.example`
  (`EXPO_PUBLIC_NOTIFICATIONS_ENABLED`), `README.md`.
- **APIs**: previews untouched — no play route, game, progression, sync, or data-layer changes.
- **Dependencies**: none added (no native notification SDK without a credentialed release; the real
  provider plugs into the seam later).
- **Tests**: preferences (defaults, validation, normalization), policy (cadence matrix incl. week
  rollover and disabled, stable copy, deep-link routes), service (noop default/unavailable results,
  create + testing seams), store (toggle persistence through the seam), parent-reminders component
  (unavailable note, day/hour controls, disabled/enabled states).
- **Out of scope (later stages)**: App Check + Crashlytics + Analytics (18), performance/security
  hardening (19), accessibility polish (20), release (21).

## Dependencies

16-monetization-v1 (the inert-seam + parent-gated UI pattern this stage replicates), 10-child-profile-
v1 (parent gate / parent area placement), 14-content-management-v1 (remote pack channel that a future
server-push notification would announce).