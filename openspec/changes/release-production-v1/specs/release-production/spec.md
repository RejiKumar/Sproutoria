## Purpose

Stage 21 verifies and hardens the production release machinery. The required QA-APK and PROD-EAS
GitHub workflows, their supporting scripts, and the promotion-gated runbooks already exist; this
stage audits them against every roadmap requirement and closes the honest gaps that are addressable
without a live GitHub/EAS/Play environment: the Stage 19 secret audit now runs in every CI and
release pipeline, and the PROD job gains `format:check` parity. Activation of the pipelines (a real
build run) and console-side activities (EAS monitoring, Play submission/rollback) are documented
manual post-merge steps.

## ADDED Requirements

### Requirement: Security audit gates every pipeline
`npm run security:check` SHALL run as a pre-build step in `ci.yml` (every `qa` push/PR),
`release-qa-apk.yml`, and `release-prod-aab.yml`, before the environment-validation/build step, so
committed secrets (private keys, keystores, service-account JSON, EAS/Expo tokens, populated env
placeholders) fail the pipeline. The PROD workflow SHALL also run `format:check`.

#### Scenario: A pipeline with no committed secrets passes the audit
- **WHEN** any CI or release workflow starts and the working tree carries no secret patterns
- **THEN** the security audit step exits 0 and the job continues

#### Scenario: A committed secret blocks the build
- **WHEN** the tracked tree contains a private-key block, keystore, service-account JSON, or EAS
  token
- **THEN** the audit exits non-zero and the pipeline fails before any build step

### Requirement: Release requirements are verified, not assumed
Every roadmap acceptance criterion SHALL be cross-checked against the actual repository in
`acceptance-evidence.md`: `workflow_dispatch` triggers, `qa`-only / `prod`-only branch gates,
fail-closed QA/PROD env validation, signed release APK artifact upload, EAS production AAB with
build-id reporting, no automatic Play submission, and the manual PO-approved promotion sequence.

#### Scenario: Every roadmap requirement has an evidence entry
- **WHEN** the roadmap's "Required GitHub Release Workflows" and acceptance criteria are reviewed
- **THEN** each maps to a verified workflow file/step/script or is explicitly listed as a
  post-merge device/console activity

## DESIGN CONSTRAINTS (unchanged)

- Zero new dependencies, services, network paths, or cost; no auto-merge; no automatic Google Play
  submission anywhere in the workflows.
- The Stage 19 security audit is reused unchanged (no new patterns, no new allowlists).
- Activities requiring unavailable credentials/consoles are documented manual release steps.