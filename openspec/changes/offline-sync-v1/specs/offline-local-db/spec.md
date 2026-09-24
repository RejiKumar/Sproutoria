## Purpose

Makes WonderSprout local-first by persisting parent/child domain data durably on-device in SQLite —
parent-scoped, migrated, and accessed only through repositories — so reads and writes succeed offline.

## ADDED Requirements

### Requirement: Durable local database with migration
The app SHALL persist parent/child domain data in a local SQLite database opened through the
`expo-sqlite` promise API via a `SqlDatabase` seam, and SHALL apply migrations tracked by PRAGMA
`user_version` so the schema advances only once per installed app version.

#### Scenario: Database opens and migrates once
- **WHEN** the app first starts after install
- **THEN** the local database is created, `user_version` moves to `SCHEMA_VERSION`, and all tables exist

#### Scenario: Reads and writes never touch the network
- **WHEN** UI or sync code reads or writes children, progression, sessions, or outbox rows
- **THEN** the operation runs against the local database with no network dependency and succeeds offline

### Requirement: Parent-scoped rows
Child profiles, progression, and sessions SHALL be scoped by parent UID so the fixed child slot ids are
unique per parent and one device can hold multiple parents' data without collisions.

#### Scenario: Same slot id under two parents never collides
- **WHEN** two parents each add a child occupying `slot0`
- **THEN** both profiles, their progression, and their sessions exist independently in the database

### Requirement: Repository facade
All local data access SHALL go through repositories exposed by `createRepositories(db)`; neither UI nor
sync code emits SQL directly.

#### Scenario: Repositories are the only data access
- **WHEN** any part of the app needs children, progression, sessions, content meta, or outbox data
- **THEN** it uses a repository function, never raw SQL

### Requirement: Transient progression store with edge persistence
The progression store SHALL be an in-memory zustand store without AsyncStorage persistence; it SHALL be
hydrated from SQLite at startup, and session recording SHALL persist locally without blocking gameplay.

#### Scenario: Signed-out sessions stay fully local
- **WHEN** a session completes while no parent is signed in
- **THEN** progression/session data persists to SQLite with no cloud op and no sync request