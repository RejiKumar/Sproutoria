## Purpose

Parent-facing notifications made useful, optional, and non-manipulative: a persistent parent-level
opt-in preference, a conservative-frequency policy (one weekly parent summary at most), stable
non-nudge copy, and deep-link routes — all behind an inert service seam so QA ships with zero
network/SDK/cost and the real provider plugs in at a credentialed release.

## ADDED Requirements

### Requirement: Inert notification service seam
A `NotificationService` SHALL expose `requestPermission`, `schedule`, and `cancelAll` returning
`unavailable | granted | denied` / `unavailable | scheduled` / `unavailable | cancelled`. The default
`NoopNotificationService` SHALL report permission `unavailable` and resolve every action to
`unavailable` with no native module and no network. `createNotificationService()` SHALL return the
noop service for every build this stage, keyed from `EXPO_PUBLIC_NOTIFICATIONS_ENABLED` (documented,
default false), and a test-only seam SHALL allow injecting a fake service.

#### Scenario: The noop service is the default and stays inert
- **WHEN** the notification service is created without `EXPO_PUBLIC_NOTIFICATIONS_ENABLED=true`
- **THEN** it reports permission `unavailable`
- **AND** scheduling and cancelling resolve to `unavailable` with no side effects

#### Scenario: A fake service drives the UI in tests
- **WHEN** a test injects an available fake service via the testing seam
- **THEN** consumers schedule/cancel through the fake and observe its results

### Requirement: Persistent, opt-in parent preferences
A `preferences` store SHALL persist parent-level notification preferences to local storage with
defaults (`enabled: false`, `weeklySummaryDay: 0` (Sunday), `weeklySummaryTime: '18:00'`) and SHALL
validate inputs (boolean `enabled`, day in 0–6, time matching `HH:mm`). The store SHALL be
parent-account-scoped and never stored per child profile, and read-time normalization SHALL fold
invalid persisted values back to defaults.

#### Scenario: Defaults are off and validated
- **WHEN** preferences are first read
- **THEN** the store exposes the off defaults
- **AND** an invalid day, time, or non-boolean `enabled` is rejected by validation with a message

#### Scenario: Corrupt persisted state folds to defaults
- **WHEN** stored values are malformed (out-of-range day, bad time shape, missing fields)
- **THEN** normalization returns safe defaults without crashing

### Requirement: Conservative-frequency policy engine
A pure `nextScheduleAt(prefs, now)` SHALL return `null` when `enabled` is false or the cadence is
invalid, and otherwise the next strict future instant of the weekly `day+time`, rolling over the week
boundary — guaranteeing at most one scheduled notification per week. `summaryNotification(prefs,
counts)` SHALL build a stable `NotificationRequest` (kind `weekly-parent-summary`, fixed non-nudge
title/body) carrying `data.route`. `routeForKind(kind)` SHALL map `weekly-parent-summary` to `/parent`.

#### Scenario: Disabled or malformed means no schedule
- **WHEN** preferences are disabled, or the day is out of range, or the time is malformed
- **THEN** `nextScheduleAt` returns `null`

#### Scenario: Next occurrence rolls over the week boundary
- **WHEN** the latest weekly day/time for the current week has already passed
- **THEN** the result is the same day/time one week later
- **AND** when the target is still ahead this week, the result stays within the current week

#### Scenario: The summary carries stable, neutral copy and a deep link
- **WHEN** a weekly summary is produced for a parent
- **THEN** the title is "Weekly progress summary", the body is neutral (no streaks/nudges), and
  `data.route` equals `/parent`

### Requirement: Parent reminders card behind the parent gate
A `parent-reminders` section SHALL mount inside the parent area, render "Notifications aren't
available in this build yet." when the service reports `unavailable`, and render day/hour preference
controls (persisting to the store) when the service is available. No child-facing surface SHALL
reference notifications.

#### Scenario: Unavailable build shows the unavailable note
- **WHEN** the notification service reports `unavailable`
- **THEN** the card shows the unavailable note

#### Scenario: An available service shows persistent day/time controls
- **WHEN** an available service is present
- **THEN** the card renders weekday and hour controls that persist to the preferences store