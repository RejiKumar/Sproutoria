## Purpose

Queues cloud-bound writes in a persisted outbox and drains them with a single-flight coordinator that
emits idempotent Firestore writes, applies a bounded conflict/retry/drop policy, and records conflicts.

## ADDED Requirements

### Requirement: Persisted sync outbox
Successful local writes that need to reach the cloud SHALL enqueue an operation in the outbox table with
its parent UID, kind, entity id, payload, attempts, and timestamps; a pending op SHALL be replaced
(coalesced) when another op of the same kind targets the same entity.

#### Scenario: A write survives until it syncs
- **WHEN** a child is created or deleted while offline
- **THEN** the outbox keeps `child.upsert`/`child.delete` pending until a sync applies or drops it

#### Scenario: Repeated same-target writes coalesce
- **WHEN** several progression syncs accumulate for one child while pending
- **THEN** only one pending op remains for that kind + child, carrying the latest payload

### Requirement: Background sync with idempotent cloud writes
A coordinator SHALL drain pending outbox ops to the cloud using stable document ids, one op at a time,
yielding between drains and re-running when a request races an active pass. Cloud writes SHALL be
idempotent so retried ops converge instead of duplicating.

#### Scenario: Drain applies and acknowledges ops
- **WHEN** a signed-in pass runs while outbox ops are pending
- **THEN** each op is written to Firestore with a stable doc id, marked done, and `lastSyncedAt`/
  `pendingCount` update

#### Scenario: A racing request queues one more pass
- **WHEN** `requestSync` fires while a pass is already draining
- **THEN** exactly one additional pass runs afterwards

#### Scenario: Retried ops do not duplicate data
- **WHEN** a progression or session op is applied more than once (same revision / deterministic session id)
- **THEN** the cloud document reflects the same single logical write

### Requirement: Conflict and ceiling policy
Ops SHALL be bounded by `MAX_OUTBOX_ATTEMPTS` and dropped past it; `child.upsert` SHALL drop on a
server-side refusal (cloud is authoritative for slots), while idempotent `progression.sync`,
`session.append`, and `child.delete` retry; dropped conflicts SHALL be recorded in sync metadata.

#### Scenario: Server-refused slot is dropped and recorded
- **WHEN** a `child.upsert` is refused by Firestore rules
- **THEN** the op is dropped, `sync_meta.lastConflict` records kind/entity/message/time, and the next
  pull converges the local row

#### Scenario: Offline ops retried toward the ceiling
- **WHEN** ops keep failing with offline-style errors
- **THEN** they are retried on subsequent passes and dropped only after the attempt ceiling