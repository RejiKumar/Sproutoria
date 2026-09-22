## Purpose

Guarantees that QA and production WonderSprout builds operate against fully separate Firebase environments with explicit, build-time-validated environment selection and fail-safe behavior, so the two environments can never cross-connect.

## ADDED Requirements

### Requirement: Separate QA and PROD Firebase environments
The project SHALL define two distinct environments, QA and PROD, each backed by its own Firebase environment/project with its own application configuration. Environment separation SHALL NOT be simulated by changing collections or namespaces inside a single Firebase project.

#### Scenario: Distinct projects per environment
- **WHEN** a QA build and a PROD build are produced
- **THEN** each references its own Firebase environment with distinct project identifiers and configuration

### Requirement: Explicit environment selection with build-time validation
The selected environment SHALL be explicit and SHALL be validated by the build process; missing or mismatched configuration SHALL fail the build safely rather than falling back silently.

#### Scenario: PROD build with incomplete configuration
- **WHEN** a PROD build runs without complete production configuration
- **THEN** the build fails safely and does not fall back to QA configuration

#### Scenario: Environment label mismatch
- **WHEN** the resolved app-environment label does not match the environment the build was launched for
- **THEN** the build fails and reports the mismatch

### Requirement: Environments never cross-connect
QA builds SHALL never connect to production Firebase resources, and PROD builds SHALL never connect to QA Firebase resources.

#### Scenario: Cross-environment connection blocked before output
- **WHEN** a QA build is attempted with production configuration values (or vice versa)
- **THEN** validation rejects the build before any installable output is produced

### Requirement: Local development selects QA
Local development SHALL target the QA environment by default; using production configuration locally SHALL be an explicit, documented, deliberate action.

#### Scenario: Default local environment
- **WHEN** a developer runs the app locally with default settings
- **THEN** the app resolves the QA environment configuration

#### Scenario: Explicit production local run
- **WHEN** a developer explicitly selects production configuration for a local run
- **THEN** the environment label and validation path confirm the selection before the app starts