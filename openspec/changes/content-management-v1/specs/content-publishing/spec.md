## Purpose

Provides the admin-side content workflow for viewing and publishing versioned aggregate content
documents: validated single-document builds with deterministic checksums, semantic version bumping,
and stable machine-readable validation, so every published document is exactly what the app's
content-updates capability trusts.

## ADDED Requirements

### Requirement: Aggregate document build with deterministic checksum
The publishing tooling SHALL produce a single aggregate content document containing a full content
pack and a checksum; the checksum SHALL be deterministic for the same pack regardless of
insignificant key ordering, so identical content always yields the identical document checksum.
Building SHALL require a structurally valid pack.

#### Scenario: A valid pack builds into a single document
- **WHEN** a structurally valid content pack is provided to the tooling
- **THEN** a single aggregate document is produced that carries the pack, the computed checksum, and a
  publication timestamp

#### Scenario: Identical content yields the identical checksum
- **WHEN** the same content pack is serialized in different key orders
- **THEN** the produced document checksum is identical in both cases

### Requirement: Publish-time validation
The publishing tooling SHALL validate a pack against the shared content schema and reference
integrity rules before any document is written; on invalid input it SHALL report every violation in a
stable machine-readable form and produce no document.

#### Scenario: A valid pack validates successfully
- **WHEN** a pack passes schema and reference-integrity validation
- **THEN** the tooling reports success, prints the pack name, version, and locale, and may emit the
  document

#### Scenario: An invalid pack fails without emitting
- **WHEN** a pack fails schema or reference-integrity validation
- **THEN** the tooling lists every violation and exits with a non-zero status without writing a
  document

### Requirement: Semantic version bumping
The publishing tooling SHALL support bumping a pack's `meta.version` by patch, minor, or major so
published documents can be made strictly newer than the previous release's content; a bump SHALL only
ever increase the version.

#### Scenario: Patching bumps the patch segment
- **WHEN** the tooling bumps patch on version `0.3.0`
- **THEN** the pack's version becomes `0.3.1`

#### Scenario: Minor bump resets the patch segment
- **WHEN** the tooling bumps minor on version `0.3.5`
- **THEN** the pack's version becomes `0.4.0`