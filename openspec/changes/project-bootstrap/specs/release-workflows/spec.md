## Purpose

Defines the release pipelines that produce the QA release APK (the artifact used for Product Owner verification) and the production EAS AAB (the artifact for Google Play Console submission), including branch gating, environment isolation, protected signing credentials, and artifact identification.

## ADDED Requirements

### Requirement: Permanent qa and prod branches with manual promotion
The repository SHALL have two permanent branches, `qa` and `prod`. Implementation SHALL be committed to `qa` first. `prod` SHALL receive only explicitly approved promotions from `qa`. No CI automation SHALL merge `qa` into `prod`, and no feature or development branch SHALL be deployed to production directly.

#### Scenario: Promotion requires explicit approval
- **WHEN** a QA release has been verified by the Product Owner
- **THEN** it is promoted to `prod` through an explicit approval-gated merge, never automatically

#### Scenario: No automatic promotion path
- **WHEN** changes land on `qa`
- **THEN** nothing automatically merges into `prod` or triggers a production build

### Requirement: QA release APK workflow
A QA release workflow SHALL run on manual dispatch only, from the `qa` branch only, using QA configuration only. It SHALL run type check, lint, and the unit/component test suite, build a signed Android release APK, and upload it as a GitHub Actions artifact. It SHALL NOT publish to Google Play, SHALL NOT use production configuration or secrets, and SHALL fail safely when required QA configuration is unavailable.

#### Scenario: Manual QA release from qa
- **WHEN** the QA release workflow is manually dispatched on the `qa` branch with QA configuration present
- **THEN** checks pass, a signed release APK is built and uploaded as an artifact, and no production resources are referenced

#### Scenario: Non-qa dispatch rejected
- **WHEN** the QA release workflow is dispatched on any branch other than `qa`
- **THEN** the workflow aborts and reports that it only runs from the `qa` branch

#### Scenario: Missing QA configuration fails safely
- **WHEN** the QA release workflow runs without required QA configuration
- **THEN** the workflow fails and uploads no artifact

### Requirement: QA release artifact identity
The QA release APK artifact SHALL be identifiable by app version, build number, Git commit SHA, and the QA environment.

#### Scenario: Artifact named for release identity
- **WHEN** a QA release APK is uploaded
- **THEN** its artifact name or metadata records the app version, build number, commit SHA, and the QA environment

### Requirement: PROD EAS AAB workflow
A PROD release workflow SHALL run on manual dispatch only, from the `prod` branch only, using PROD configuration only. It SHALL authenticate to Expo/EAS using protected GitHub secrets, build the production `.aab` via EAS, and report the EAS build identifier. It SHALL NOT publish to Google Play, SHALL NOT trigger automatically on `qa` changes, and SHALL NOT bypass the Product Owner approval gate.

#### Scenario: Manual PROD release from prod
- **WHEN** the PROD release workflow is manually dispatched on the `prod` branch with PROD configuration and protected credentials
- **THEN** EAS builds the production `.aab` and the workflow reports the EAS build identifier

#### Scenario: PROD build fails safely without PROD credentials
- **WHEN** the PROD release workflow runs without production credentials or complete production configuration
- **THEN** the workflow fails safely and does not use QA configuration or QA secrets

### Requirement: Signing credentials protected
Android signing keystores and signing passwords SHALL be stored only in protected secret stores (GitHub Actions secrets for QA; EAS-managed credentials for PROD) and SHALL never be committed to source control.

#### Scenario: QA APK signed from secrets
- **WHEN** the QA release workflow builds the release APK
- **THEN** it signs with a keystore loaded from GitHub Actions secrets, never from the repository

#### Scenario: PROD AAB signed via EAS credentials
- **WHEN** the PROD release workflow builds the production AAB
- **THEN** signing uses EAS-managed credentials, never repository-stored key material

### Requirement: Version and build number on releases
Every release SHALL carry an explicit app version and build number derived from the repository's committed app configuration.

#### Scenario: Versioned release
- **WHEN** a QA APK or PROD AAB is produced
- **THEN** the app version and build number from the committed app config are applied and reflected in the artifact