## Purpose

Analytics, privacy, and safety made explicit and child-safe: an inert, privacy-gated analytics
pipeline that cannot express child personal data, a parent privacy center (data inventory, analytics
opt-in, on-device erase), an inert App Check seam, a deterministic child-safe review of every string
that ships to the child, and a least-privilege Firestore rules source. Zero new dependencies, zero
network without a credentialed release, zero cost.

## ADDED Requirements

### Requirement: Inert, privacy-gated analytics pipeline
An `AnalyticsService` SHALL expose `setEnabled` and `logEvent`. The default `NoopAnalyticsService`
SHALL be a no-op with `available: false` and no SDK/network. `createAnalyticsService()` SHALL key off
`EXPO_PUBLIC_ANALYTICS_ENABLED=true` (documented, default false) and SHALL still return the noop
service this stage. `trackEvent(name, params)` SHALL log only when the env flag, an available
service, and the parent's persisted `analyticsOptIn` (default false) all hold, via a test-only
service-injection seam.

#### Scenario: Analytics stays inert by default
- **WHEN** the analytics service is created without `EXPO_PUBLIC_ANALYTICS_ENABLED=true`
- **THEN** it is the noop service and `available` is false
- **AND** `setEnabled`/`logEvent` have no effect

#### Scenario: Opt-in gates tracking
- **WHEN** the parent's analytics opt-in is false (the default)
- **THEN** `trackEvent` drops the event even when the service is available

### Requirement: Events and params are allowlisted (no child PII)
`sanitizeEvent(name, params)` SHALL drop unknown event names and any parameter whose key or value
type is not in a fixed allowlist. The allowlist SHALL contain no keys that can carry a child's
nickname, avatar, age band, or progression data.

#### Scenario: A PII-looking payload is sanitized
- **WHEN** `trackEvent` receives a param key like `child_name`, `avatar`, or `age_band`
- **THEN** the key is absent from the logged event

### Requirement: Parent privacy center
A persisted `privacy` store SHALL hold `analyticsOptIn` (default false) in AsyncStorage
(`wondersprout/privacy/v1`), parent-scoped. A `privacy-center` SHALL render behind the parent gate an
inventory of where data lives, the analytics opt-in toggle (persisting to the store), and an
"Erase local data" action that requires a confirmation step and runs an injectable `EraseService`
(`erased | unavailable | failed`). The default eraser SHALL clear AsyncStorage and, when available,
`expo-sqlite`'s `deleteDatabaseAsync`; tests SHALL inject a fake eraser.

#### Scenario: Opt-in defaults off and persists
- **WHEN** the privacy store is first read
- **THEN** `analyticsOptIn` is false, and toggling it persists to storage

#### Scenario: Erasure requires confirmation
- **WHEN** a parent taps "Erase local data"
- **THEN** nothing is erased until a confirmation is explicit, and the eraser result is surfaced

### Requirement: Inert App Check seam
An `AppCheckProvider` SHALL expose `available` and `getToken`. The default `NoopAppCheck` SHALL report
`available: false` and resolve `getToken` to `unavailable` with no SDK/network.
`createAppCheckProvider()` SHALL key off `EXPO_PUBLIC_APP_CHECK_ENABLED` (documented, default false)
and a test seam SHALL allow injection. Real Play Integrity validation is deferred.

#### Scenario: App Check stays inert by default
- **WHEN** the provider is created without `EXPO_PUBLIC_APP_CHECK_ENABLED=true`
- **THEN** it reports `available: false` and `getToken` resolves to `unavailable`

### Requirement: Child-safe content review
`reviewContentForChildSafety(pack)` SHALL be pure and scan every child-facing string (game and
character names/descriptions, level names, question prompts and options) for (1) a fixed banned-term
list, (2) external URLs, and (3) monetization/promo language (`buy`, `subscribe`, `price`, `ads`,
`promo`, `discount`, streak-nag phrases). It SHALL return a deterministic ordered list of findings
with `ok` false when any finding exists.

#### Scenario: Clean content passes
- **WHEN** a pack contains no banned terms, URLs, or monetization/promo words
- **THEN** the review returns zero findings and `ok` is true

#### Scenario: Unsafe copy is reported with its location
- **WHEN** a game description contains a URL or promo word, or a prompt contains a banned term
- **THEN** the review returns findings identifying the field path and reason

### Requirement: Least-privilege Firestore rules source
A `firestore.rules` SHALL be committed such that only authenticated users may access data beneath
`parents/{uid}` where `request.auth.uid == uid`, with every other path denied. Deployment and
end-to-end rule tests are deferred to the release stage.

#### Scenario: Rules scope access to the owning parent
- **WHEN** a request is evaluated against `parents/{uid}`
- **THEN** it is allowed only if `request.auth.uid == uid`
- **AND** all other paths are denied by default