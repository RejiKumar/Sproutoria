# Proposal: analytics-safety-v1

## Why

Stage 18 owns analytics, privacy, and child safety. The roadmap wants Analytics/Crashlytics/App
Check availability, Firestore security rules, data minimization, deletion, parent gates, privacy
controls, and child-safety checks. Real `@react-native-firebase/*` analytics/crashlytics/app-check
SDKs are native, need config plugins and credentialed rebuilds, and cannot be validated here — so,
mirroring Stages 16–17, this stage ships the **inert seams** behind documented env flags plus every
piece of analytics/privacy/safety behavior that is honestly implementable and testable on-device:
a privacy-gated analytics event pipeline with a strict PII-free allowlist, a parent privacy center
with opt-in analytics and a local-data erase flow, an App Check seam, a deterministic child-safe
content review of all copy that ships to children, and a least-privilege Firestore rules source that
documents the cloud boundary for the credentialed release.

## What Changes

- **Privacy-gated analytics pipeline** (`src/analytics/`): an `AnalyticsService` seam
  (`setEnabled`, `logEvent`) defaulting to `NoopAnalyticsService` (no SDK, no data, no network).
  `createAnalyticsService()` stays inert unless `EXPO_PUBLIC_ANALYTICS_ENABLED=true`, and still
  stays inert until the native provider is added in a credentialed release — exactly like billing and
  notifications. `trackEvent(name, params)` sanitizes against a fixed event/param allowlist, drops
  unknown events and disallowed keys, and logs **only when** the analytics flag, the service, and the
  parent's persisted `analyticsOptIn` all agree. No child personal data can be expressed by the
  allowlist by construction.
- **Privacy center** (`src/privacy/`): a persisted `privacy` store (`wondersprout/privacy/v1`,
  parent-scoped) with `analyticsOptIn` (default false), a `privacy-center` card behind the parent
  gate listing where data lives, the analytics opt-in toggle, and an "Erase local data" flow backed
  by an `erase` seam (`AsyncStorage.clear()` + SQLite db deletion guarded behind `deleteDatabaseAsync`
  availability); a confirmation step must pass before erasure. Tests inject a fake eraser.
- **App Check seam** (`src/safety/appCheck.ts`): `AppCheckProvider` with `NoopAppCheck` default
  (`available: false`, token → `unavailable`, no SDK/network), `createAppCheckProvider()` keyed from
  `EXPO_PUBLIC_APP_CHECK_ENABLED` (documented, default false), and a testing seam. Real Play
  Integrity validation is deferred to the credentialed release.
- **Child-safe content review** (`src/safety/contentSafety.ts`): a pure
  `reviewContentForChildSafety(pack)` that scans every child-facing text field (game names/descriptions,
  level names, question prompts/options, character names) for a fixed banned-term list, external URLs,
  and monetization/promo language. Returns deterministic findings; the parent area shows an honest
  "Content safety review: passed / N findings" summary for the bundled pack.
- **Firestore rules source** (`firestore.rules`): least-privilege template — authenticated parents
  may only read/write beneath `parents/{uid}`, everything else denied. Documented for the credentialed
  deploy; not applied in CI.
- **Config/docs**: `.env.example` documents `EXPO_PUBLIC_ANALYTICS_ENABLED` (existing) and adds
  `EXPO_PUBLIC_APP_CHECK_ENABLED=false`; README gains a Stage 18 section; OpenSpec artifacts +
  acceptance evidence.

## Capabilities

### New Capabilities

- `analytics-privacy`: inert analytics-service seam gated by env + persisted parent opt-in, sanitized
  PII-free event pipeline, privacy-center card (data inventory, analytics opt-in, erase-local-data
  flow), and the persisted privacy store.
- `safety`: inert App Check seam, deterministic child-safe content review over all child-facing copy,
  and the least-privilege `firestore.rules` source.

### Modified Capabilities

- None. Main specs directory (`openspec/specs/`) is still empty; this change carries delta specs.

## Impact

- **New source**: `src/analytics/` (service, events, track + tests), `src/privacy/` (store, erase,
  privacy-center + tests), `src/safety/` (appCheck, contentSafety, content-safety summary + tests),
  `firestore.rules`, `src/components/privacy-center.tsx`, `src/components/content-safety.tsx`
  (+ tests).
- **Modified source**: `app/parent.tsx` (mount privacy center + safety summary), `.env.example`
  (`EXPO_PUBLIC_APP_CHECK_ENABLED`), `README.md`.
- **APIs**: play/game/progression/sync untouched. Analytics is self-contained; no gameplay path
  calls it this stage.
- **Dependencies**: none added (native SDKs deferred to credentialed releases behind the seams).
- **Tests**: analytics service/events/track (inert default, opt-in gating, allowlist sanitization),
  privacy store (defaults/persistence/normalization), erase seam (confirm gate, results), app-check
  seam (inert default, env key, testing seam), content-safety review (banned term, URL, promo
  language; clean pack), privacy-center component (opt-in toggle persists, erase confirm flow),
  content-safety summary component.
- **Out of scope (later stages)**: performance/security hardening (19), polish/accessibility (20),
  release (21), the actual native iOS/Android analytics-crashlytics-app-check configuration.

## Dependencies

16-monetization-v1 + 17-notifications-v1 (the inert-seam + parent-gated card pattern), 12-offline-
sync-v1 (the local data stores and cloud sync surface this stage documents and can erase),
10-child-profile-v1 (parent gate / parent area placement), 05-content-model-v1 (the pack definition
reviewed for child safety).