# Proposal: release-production-v1

## Why

Stage 21 owns the production release machinery. Project-bootstrap already scaffolded the required
release workflows (`.github/workflows/release-qa-apk.yml`, `release-prod-aab.yml`) and their
supporting scripts (`patch-gradle-signing.mjs`, `patch-rive-android-cmake.mjs`,
`sync-google-services.mjs`, `report-eas-build.mjs`, `validate-env.mjs`), plus the promotion-gated
runbooks in README. This stage is therefore a **release-readiness audit + gap-closure**: every
roadmap requirement is verified against the actual repository, and the Stage 19 security audit is
finally wired into every CI/release pipeline (deterministic, offline, no secrets — exactly what it
was built for). What genuinely cannot be done without a GitHub repo, Android SDK, EAS account, or
Play Console owned storefront — an actual build run, live EAS monitoring, Play submission/rollback —
is honestly documented as device/console activities in README + acceptance evidence, per the
invariant that nothing here is automatic or skip-guarded.

## What Changes

- **Security audit in all pipelines**: `npm run security:check` is added to `ci.yml`,
  `release-qa-apk.yml`, and `release-prod-aab.yml`, so credentials, keystores, service-account
  JSON, and EAS tokens can never reach a build. `format:check` is added to the PROD workflow for
  parity with QA/CI.
- **Release-readiness audit** (OpenSpec + `acceptance-evidence.md`): every roadmap requirement is
  cross-checked — workflow_dispatch triggers, `qa`-only / `prod`-only branch gates, QA/PROD
  fail-closed env validation (`validate:env`, prod label only when explicitly `prod`), pre-build
  gates, signed release APK artifact, EAS production AAB with build-id reporting, no automatic Play
  submission, manual PO-gated promotion.
- **Docs**: README gains a Stage 21 "production release" section summarizing what is automated,
  what stays manual (QA install/PO approval/`qa → prod` merge/Play submission), and the deferred
  device/console activities (first real build run, EAS monitoring, Play Console track/rollback).

## Capabilities

### New Capabilities

- `release`: verified, audit-documented QA-APK and PROD-EAS release pipelines that fail closed on
  the wrong branch, wrong env, failed gates, or committed secrets; promotion stays exclusively
  manual and PO-approved.

### Modified Capabilities

- `ci`: the Stage 19 security audit now runs on every `qa` push/PR, not just locally.

## Impact

- **New source**: none beyond OpenSpec artifacts.
- **Modified source**: `.github/workflows/ci.yml`, `release-qa-apk.yml`, `release-prod-aab.yml`
  (one step each — `security:check`; plus `format:check` in PROD), `README.md` (Stage 21 section).
- **APIs**: none (workflow YAML + docs only).
- **Dependencies**: none added.
- **Tests**: no new JS tests (no business logic changed); workflow syntax verified by
  `npx actionlint` on the three edited files, and every existing gate rerun green.
- **Out of scope (blocked by unavailable credentials/consoles)**: a real workflow execution,
  on-device/emulator install validation, EAS account monitoring, Play Console track/submission and
  rollback. Each is documented as a post-merge release activity in README + acceptance evidence.

## Dependencies

19-performance-security-v1 (the `security:check` audit this stage wires into CI), project-bootstrap
(Stage 01 — the workflows/scripts/runbooks being audited), 20-polish-accessibility-v1 (the stage
just before release verification).