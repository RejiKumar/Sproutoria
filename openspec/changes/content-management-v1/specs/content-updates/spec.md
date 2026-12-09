## Purpose

Delivers the effective content pack to the app: bundled content by default, upgraded in place by a
validated, newer aggregate content document fetched from Firestore at signed-in startup and cached
locally, so new content reaches devices without an app update while ordinary gameplay stays on-device.

## ADDED Requirements

### Requirement: Versioned content resolution
The app SHALL resolve a single effective content pack per launch: the bundled pack by default; a
cached remote pack SHALL be served instead only when it is structurally valid, checksum-consistent,
and reports a strictly newer semantic version than the bundled pack. Version comparison SHALL be
numeric per `major.minor.patch` segment. A remote pack with an equal or older version SHALL never be
served.

#### Scenario: Bundled pack serves when no remote content exists
- **WHEN** no remote pack has ever been installed and cached locally
- **THEN** the app serves the bundled pack and reports that content is bundled

#### Scenario: Newer valid remote content is served
- **WHEN** a cached remote pack is structurally valid, checksum-consistent, and has a strictly newer
  semantic version than the bundled pack
- **THEN** the app serves the cached remote pack and reports the remote version

#### Scenario: Equal or older remote content is ignored
- **WHEN** a cached or fetched remote pack has a semantic version equal to or older than the served
  pack
- **THEN** the app continues to serve the existing pack and never downgrades

### Requirement: Signed-in aggregate content refresh
At startup of a signed-in session the app SHALL attempt at most one refresh of the aggregate content
document for the app's locale channel; the document SHALL contain a whole content pack, never
per-question data. A fetched document SHALL be installed only after the pack validates, its checksum
matches, and its version is strictly newer than the currently served pack. Refresh failures SHALL be
silent: content stays on the current pack, gameplay is unaffected, and no error is surfaced to child
screens.

#### Scenario: Refresh installs a valid newer pack
- **WHEN** a signed-in startup fetches a structurally valid aggregate document whose pack has a
  matching checksum and a strictly newer version than the served pack
- **THEN** the pack is cached locally and becomes the effective content after the refresh completes

#### Scenario: Invalid or mismatched document is rejected
- **WHEN** a fetched or cached document fails structural validation or its checksum does not match its
  pack
- **THEN** the document is discarded and the current effective content is kept

#### Scenario: Offline, absent, or same-version refresh is a no-op
- **WHEN** startup is offline, the document does not exist, or the document's version is not strictly
  newer
- **THEN** refresh completes silently and the previously effective content continues to be served

#### Scenario: Signed-out startup performs no content network call
- **WHEN** the app starts without a signed-in parent
- **THEN** no content document is fetched over the network and only local content is consulted

### Requirement: Local caching with offline fallback
An installed remote pack SHALL be persisted locally so a later launch serves it without any network
access; when no cached remote pack is valid, the bundled pack SHALL be the fallback. Content reads and
the background refresh SHALL use the aggregate document model only, never one read per question or per
level.

#### Scenario: Offline launch still serves the cached remote pack
- **WHEN** a device launches offline after a newer remote pack was previously installed
- **THEN** the cached remote pack is served with no network access

#### Scenario: Fresh offline install serves bundled content
- **WHEN** a device launches offline with no valid cached remote pack
- **THEN** the bundled pack is served

### Requirement: Content status for parents
The parent area SHALL surface a read-only content status showing the served content source (bundled or
remote), the served version, the bundled version, and when the remote pack was last checked; the
status SHALL never affect gameplay or block any child-facing screen.

#### Scenario: Status shows bundled content before any update
- **WHEN** no remote pack is served
- **THEN** the parent area shows bundled source and version with no remote version

#### Scenario: Status reflects an installed remote pack
- **WHEN** a newer remote pack is cached and served
- **THEN** the parent area shows the remote source and its version alongside the bundled version and
  the last-checked time