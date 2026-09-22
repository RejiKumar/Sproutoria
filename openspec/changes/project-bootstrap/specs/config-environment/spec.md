## Purpose

Establishes how the app reads environment-driven configuration, keeps secrets out of the repository, initializes Firebase only when configured, and applies privacy-safe defaults from the first launch.

## ADDED Requirements

### Requirement: Environment-driven configuration
Application configuration SHALL be environment-driven across dev, staging, and production, read from environment variables exposed to the client, with at least an app environment flag and Firebase configuration values represented.

#### Scenario: Environment selected by variable
- **WHEN** the app starts with an app-environment variable set to dev, staging, or production
- **THEN** the configuration module resolves the corresponding environment without code changes

### Requirement: Env example file committed, secrets ignored
The repository SHALL ship a committed `.env.example` documenting every configuration variable, and local/secret values SHALL live in gitignored environment files.

#### Scenario: Fresh developer setup
- **WHEN** a developer clones the repository and follows the documented setup
- **THEN** they can create gitignored local env files from `.env.example` and run the app

### Requirement: Firebase initializes only when configured
Firebase SHALL initialize only when all required configuration values are present. When configuration is absent, the app SHALL start and run without Firebase and SHALL surface a clear development-mode indication without crashing.

#### Scenario: Firebase config absent
- **WHEN** the app starts without Firebase configuration values
- **THEN** the app runs normally and reports that Firebase is unconfigured

#### Scenario: Firebase config present
- **WHEN** the app starts with complete Firebase configuration
- **THEN** the Firebase app initializes with the provided configuration

### Requirement: Privacy-safe defaults from first launch
The app SHALL enable privacy-safe defaults from the first launch: no advertising identifier collection and analytics data collection disabled by default, changeable only through an explicit environment flag for non-child testing environments.

#### Scenario: Default data collection
- **WHEN** the app starts with default configuration
- **THEN** analytics data collection is disabled and no advertising identifier is collected

### Requirement: No secrets in repository or bundle
No secrets (private keys, server credentials, admin tokens) SHALL be committed to the repository or baked into the app bundle. Firebase client configuration is treated as non-secret public configuration and SHALL be the only Firebase material in the app.

#### Scenario: Repository scan
- **WHEN** the repository is scanned for committed secrets
- **THEN** no private keys, service-account credentials, or admin tokens are present

### Requirement: Release credentials never stored in source control
Service-account JSON files, Android keystores, signing passwords, EAS access tokens, and production environment files SHALL never be committed to the repository; they SHALL be stored only in protected secret stores (GitHub Actions secrets, EAS credentials, OS keychains) and SHALL never appear in logs.

#### Scenario: Keystore and token scan
- **WHEN** the repository is scanned for keystore files, service-account JSON, signing password files, and EAS token patterns
- **THEN** none are present in source control

#### Scenario: Credential-free CI logs
- **WHEN** any release workflow runs
- **THEN** no secret values appear in the CI logs