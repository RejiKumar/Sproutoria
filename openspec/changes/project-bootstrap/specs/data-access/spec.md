## Purpose

Defines the single repository/data-access boundary through which all content flows, using versioned bundled content for ordinary reads so gameplay never requires a network connection, with a seam prepared for future Firestore synchronization.

## ADDED Requirements

### Requirement: Single data-access boundary
All content access SHALL flow through one data-access module exposing typed provider interfaces. No other part of the application SHALL read content directly from Firestore or the network.

#### Scenario: Content fetched through provider
- **WHEN** a consuming module requests content (worlds, games, levels, questions, or static metadata)
- **THEN** the request is satisfied through the data-access boundary, not a direct Firestore or network call

### Requirement: Bundled versioned content provider
A bundled, versioned content provider SHALL serve content defined as data shipped with the app, and ordinary reads SHALL complete without network access.

#### Scenario: Offline bundled read
- **WHEN** the app requests content while offline with the bundled provider active
- **THEN** the content resolves from the app bundle with no network dependency

### Requirement: Source isolation for future remote provider
The data-access boundary SHALL isolate the content source so a Firestore-backed provider can later replace or augment the bundled provider without changing content-consuming code.

#### Scenario: Provider swap without consumer changes
- **WHEN** a remote provider is added behind the same interface
- **THEN** content-consuming code continues to work unchanged

### Requirement: Async hydration through query layer
Any remote or asynchronous data hydration SHALL go through the query layer (TanStack Query); bundled-provider reads SHALL resolve from local data without network participation.

#### Scenario: No network for local data
- **WHEN** bundled content is initialized for the query layer
- **THEN** no network request is issued

### Requirement: Content versioning
The data-access layer SHALL expose the bundled content snapshot version so remote content patches can later be matched and applied.

#### Scenario: Version available to consumers
- **WHEN** the app bundles a content snapshot
- **THEN** the data-access layer reports the snapshot version alongside the content