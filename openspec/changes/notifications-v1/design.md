# Design: notifications-v1

## Decision 1 — Notification service seam, inert by default (mirrors billing)

A `NotificationService` interface isolates every native/network concern behind three minimal verbs
(`requestPermission`, `schedule(request)`, `cancelAll()`). The sole implementation shipped is
`NoopNotificationService`: permission resolves to `unavailable`, scheduling/cancelling resolve to
`unavailable`, and there is no `expo-notifications` import, no SDK configuration, and no network.
`createNotificationService()` keys off `EXPO_PUBLIC_NOTIFICATIONS_ENABLED=true` (documented in
`.env.example`, default false) so the real local-scheduling/FCM provider can plug in during a later,
credentials-gated release without touching consumers. This respects the cost guardrails, the
"No network/Firebase calls during ordinary startup" rule, and the bootstrap note that FCM native
wiring is deferred to its owning release.

## Decision 2 — Preferences are parent-level, persistent, and opt-in

Notifications default to **off**. A parent who opts in picks a weekly summary day and time; the
preferences live in a zustand store persisted to AsyncStorage (`wondersprout/notifications/v1`,
merge-normalized on read), parent-account-scoped — never stored per child profile (minimal child
data). Values: `enabled: boolean`, `weeklySummaryDay: 0–6` (Sunday = 0), `weeklySummaryTime: 'HH:mm'`.
Validation (`validatePreferences`) rejects non-boolean `enabled`, out-of-range days, and malformed
times; `normalizePreferences` folds bad persisted values back to safe defaults so a corrupt/cross-
version storage state can never crash the app or schedule junk.

## Decision 3 — Conservative-frequency policy is pure and capped by construction

`nextScheduleAt(prefs, now)` is a pure function over a UTC-scalar `now`:
- disabled or invalid day/time → `null` (no notification ever);
- otherwise the next strict future instant of `[weeklySummaryDay][weeklySummaryTime]`, rolling over to
  the following week when the target this week has already passed;
- consequent guarantee: **at most one scheduled summary per week**, no daily or streak messaging.
All copy lives in `summaryNotification(prefs, counts)`: stable title "Weekly progress summary" and a
neutral body that does not nudge or shame ("Your child's weekly learning summary is ready."). This
satisfies "useful, optional, and non-manipulative."

## Decision 4 — Deep links are a routed contract

Notification kinds map to app routes through `routeForKind(kind)`. `weekly-parent-summary` →
`/parent` (the existing parent tab route). A `NotificationRequest` carries `data: { route }` so the
future native provider can hand the route to the router on tap. Only one kind exists this stage;
adding kinds is a one-line mapping change plus spec update.

## Decision 5 — Parent reminders card inside the parent gate, honest states

`parent-reminders` mounts only within `ParentGate` and follows the Stage 16 shop's honest-state
pattern: when the service reports `unavailable` (true in every QA build this stage) it renders only
the heading, neutral explainer, and the "Notifications aren't available in this build yet." note.
When an available service is present (a release build, or an injected fake in tests) it renders the
opt-in toggle and, once enabled, weekday/hour pills that persist to the store. No child-facing
surface ever mentions notifications.

## Consequences

- **Positive**: zero new deps/SDKs/network/cost; honest QA behavior; fully unit-tested decision
  matrix (cadence, copy, routes, defaults, corruption-safe normalization); preferences and policy are
  release-ready behind a documented flag.
- **Negative**: no real device notifications until the native provider is wired in a credentialed
  release (by design); no server-push (FCM) engagement notifications until a trusted sender exists
  (Cloud Functions is only justified then, per the cost guardrails).
- **Out of scope**: `expo-notifications` wiring, FCM token registration, server-side senders, content
  announcements, notification history/inbox.