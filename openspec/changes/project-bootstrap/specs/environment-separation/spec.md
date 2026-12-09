## Purpose

Guarantees that QA and production WonderSprout builds are unambiguous, build-time-validated build shells over a single production Firebase backend, with fail-safe label validation and no cross-build configuration leakage.

## ADDED Requirements

### Requirement: One production Firebase backend for all builds

The project SHALL use exactly one Firebase project — the production backend — for every build. Splitting Firebase by build label (QA versus PROD) SHALL NOT exist, and separation SHALL NOT be simulated by changing collections or namespaces inside the single project.

#### Scenario: QA and PROD builds share the backend

- **WHEN** a QA build and a PROD build are produced
- **THEN** both reference the same Firebase project and its single application configuration

### Requirement: Explicit build-shell selection with build-time validation

The build shell (QA or PROD) SHALL be explicit and SHALL be validated by the build process; missing or mismatched configuration SHALL fail the build safely rather than falling back silently.

#### Scenario: PROD build with incomplete configuration

- **WHEN** a PROD build runs without complete production configuration
- **THEN** the build fails safely and does not fall back to the QA shell

#### Scenario: Build-shell label mismatch

- **WHEN** the resolved app-environment label does not match the build shell the build was launched for
- **THEN** the build fails and reports the mismatch

### Requirement: Single project id enforced for both shells

Every build SHALL carry Firebase configuration whose `projectId` equals the single production project identifier (`wondersprout-759a5`); any other project id SHALL fail validation before any installable output is produced.

#### Scenario: Wrong project id rejected

- **WHEN** a build is attempted with Firebase values for a project other than the production project
- **THEN** validation rejects the build before any installable output is produced

### Requirement: QA never publishes, promotes, or merges to prod

The QA build shell SHALL be a testing/release-validation artifact only: it SHALL never publish to Google Play, SHALL never be promoted automatically, and SHALL never merge to `prod`. Automatic promotion or merge SHALL NOT exist.

#### Scenario: QA build does not publish

- **WHEN** a QA release build is produced and a QA APK is installed
- **THEN** the QA build never publishes to Google Play, never promotes, and never merges to `prod`

### Requirement: Local development selects QA shell

Local development SHALL target the QA build shell by default; overriding the local label is explicit, documented, and deliberate.

#### Scenario: Default local shell

- **WHEN** a developer runs the app locally with default settings
- **THEN** the app resolves the QA build-shell label

#### Scenario: Explicit production local run

- **WHEN** a developer explicitly selects the production label for a local run
- **THEN** the label and validation path confirm the selection before the app starts