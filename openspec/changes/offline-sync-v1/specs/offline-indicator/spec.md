## Purpose

Reports offline/syncing state from real sync outcomes (never a live network probe) and exposes a retry
action that triggers a new sync pass and re-hydrates local reads.

## ADDED Requirements

### Requirement: Offline / sync status derived from sync
The app SHALL derive offline and syncing state from coordinator outcomes and pull results, and SHALL
expose a retry action that triggers a new sync pass.

#### Scenario: Banner reflects sync failure and retry re-syncs
- **WHEN** a sync or pull fails with an offline-style error
- **THEN** the offline banner shows, and its Retry action invalidates the profile query and starts a sync

#### Scenario: Local reads work while the banner is up
- **WHEN** the offline banner is visible
- **THEN** SQLite-backed reads (profiles, dashboard) continue to work and are not gated by the banner