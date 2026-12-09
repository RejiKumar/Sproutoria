# Design: analytics-safety-v1

## Decision 1 — Analytics is a privacy-gated, inert seam

A single `AnalyticsService` (`setEnabled`, `logEvent`) isolates the (native) analytics SDK. The only
shipped implementation is `NoopAnalyticsService`: every method is a no-op, `available: false`, no
import of `@react-native-firebase/analytics`, no data, no network. `createAnalyticsService()` checks
`EXPO_PUBLIC_ANALYTICS_ENABLED=true` but still returns the noop provider this stage (the native SDK
lands in a credentialed release — the seam documents intent). `trackEvent` is the single entry point:
it logs only when the env flag, a non-noop service, and the parent's persisted `analyticsOptIn`
(preference, default false) all hold. Tests inject a fake service via
`setAnalyticsServiceForTesting()`.

## Decision 2 — Events and params are allowlisted, so child PII is inexpressible

`src/analytics/events.ts` defines a fixed allowlist of event names (e.g. `parent_area_opened`,
`session_completed`) and a fixed allowlist of param keys whose values must be string/number/boolean.
`sanitizeEvent(name, params)` drops unknown events and any key/value not in the allowlist, so the
analytics surface cannot carry nicknames, avatars, ages, or progression content by construction. A
separate Privacy Principles test asserts several PII-looking keys are rejected.

## Decision 3 — Privacy center: inventory, opt-in, and erase behind a seam

`privacy-center` (mounted in the parent area) shows an honest, static data inventory (on-device
child profiles/progression in SQLite, optional parent-account sync, no analytics by default), the
analytics opt-in toggle persisted in `src/privacy/store.ts` (`wondersprout/privacy/v1`,
parent-scoped, normalized on read), and an "Erase local data" flow: a confirmation step, then
`eraseLocalData()` which runs an `EraseService`. The production service clears AsyncStorage and calls
`expo-sqlite`'s `deleteDatabaseAsync` when present (guarded, since erasing the live DB without a
device validation pass is destructive); tests inject a fake eraser to assert the confirmation gate
and result handling. Erasure is parent-initiated and on-device; cloud deletion is documented as part
of the credentialed release (Firestore rules below).

## Decision 4 — App Check and content safety are separate seams

`src/safety/appCheck.ts` mirrors billing/notifications: `AppCheckProvider` with `NoopAppCheck`
default (`available: false`, `getToken` → `unavailable`), `createAppCheckProvider()` keyed from
`EXPO_PUBLIC_APP_CHECK_ENABLED` (documented, default false), and a testing seam; real Play Integrity
validation is deferred. `src/safety/contentSafety.ts` is a pure function over the content pack —
no state, no network: it scans all child-facing strings (game/character names and descriptions,
level names, question prompts and options) for a fixed banned-term list, external URLs, and
monetization/promo words (children's content must never talk about purchases, prices, ads, or
streak-nagging). It returns ordered findings; the parent area renders a small "Content safety review"
summary (passed / N findings) for the bundled pack.

## Decision 5 — Least-privilege Firestore rules source

`firestore.rules` documents the cloud boundary for the credentialed release: every rule is scoped to
`parents/{parentUid}` and gated on `request.auth.uid == parentUid`; nothing else is reachable. The
file is committed as infrastructure-in-code but is not deployed or asserted in CI this stage (no
Firebase CLI credentials); deployment and end-to-end rule tests join the release stage.

## Consequences

- **Positive**: the full analytics/privacy/safety decision matrix is unit-tested here with zero
  new deps, SDKs, network, or cost; child PII is structurally excluded from telemetry; parents get
  honest privacy controls and an erase path; the content that reaches children is machine-checked
  against fixed safety rules; the rules source makes the cloud boundary explicit.
- **Negative**: no real analytics/crashlytics/app-check telemetry or enforcement until the native
  SDKs are wired in a credentialed release (by design); erase touches live SQLite only when
  `deleteDatabaseAsync` is available on-device; Firestore rules verified at deploy time, not in CI.
- **Out of scope**: native SDK configuration, cloud deployment, crash reporting SDK wiring,
  analytics dashboards.