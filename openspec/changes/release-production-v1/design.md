# Design: release-production-v1

## Decision 1 — This stage is an audit plus minimal gap closure, not greenfield automation

The required workflows already exist and match the roadmap's file names, triggers, and branch gates.
Rewriting them would violate "implement only this stage and dependencies" and add risk to working,
reviewed machinery. So Stage 21 verifies each roadmap requirement against the actual repository
(recorded as a requirement↔evidence matrix in `acceptance-evidence.md`) and changes only the gaps it
can honestly close here: the security audit in every pipeline and `format:check` parity in the PROD
job. Everything that needs a GitHub Actions run, an Android SDK, EAS, or Play Console stays a
documented post-merge activity.

## Decision 2 — The secret audit gates every pipeline (Stage 19 → 21 handoff)

`npm run security:check` was built in Stage 19 to be deterministic, offline, and CI-consumable.
This stage adds it as a step in `ci.yml` (every `qa` push/PR), `release-qa-apk.yml`, and
`release-prod-aab.yml` before any env validation/build step. A committed keystore, service-account
JSON, or EAS token therefore fails the pipeline that would otherwise build from a compromised tree;
`.env.example` and the roadmap reference dirs stay allowlisted (already verified). The audit needs no
secrets and no network, so it can run in `ci.yml`'s secret-less context.

## Decision 3 — Environment isolation stays fail-closed with a single documented backend

There is exactly one Firebase backend (`wondersprout-759a5`); "QA vs PROD" is a build-shell label,
not a second backend (documented in `.env.example`/AGENTS). Isolation is enforced by (a) branch
gates — QA APK refuses to run off `qa`, PROD AAB refuses to run off `prod` — and (b)
fail-closed env validation: `validate:env -- qa`/`-- prod` exits non-zero unless the exact
required fields resolve the requested label, and the resolution rule itself (anything not explicitly
`prod` resolves to `qa`) means a release workflow can never pick PROD by accident.

## Decision 4 — Promotion is manual and recorded; automation never merges or publishes

The roadmap's promotion gate is a standing invariant this stage preserves, not a feature to
automate: QA install/verify by the PO, explicit recorded approval, a manual `qa → prod` merge, a
manual PROD workflow dispatch, and a human-before-Play-submission review. No workflow step merges,
moves tags, or calls a publish API. This is stated explicitly in the README Stage 21 section so the
guardrail is discoverable next to the runbooks.

## Consequences

- **Positive**: the full gate stack (typecheck/lint/format/tests/security audit) now runs on every
  pipeline; cross-branch and cross-env mistakes fail at the first step; the release path is
  documented end-to-end with its manual gates; nothing new can break local development.
- **Negative**: an actual release cannot be executed or verified here (no GitHub Actions run, no
  Android SDK/EAS/Play access) — the AAB/APK build success remains a post-merge device/console
  activity, documented rather than silently skipped.
- **Neutral**: workflow additions are additive steps with identical env semantics; README already
  documented the runbooks, so the Stage 21 section formalizes rather than invents them.

## Design Constraints

- Zero new dependencies, services, network behavior, or cost; no auto-merge/auto-publish anywhere.
- The Stage 19 audit is reused as-is (no new secret patterns, no new allowlists).
- Any activity requiring unavailable credentials/consoles is documented as a manual release step,
  never stubbed or mocked as "done".