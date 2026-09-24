# Acceptance Evidence — release-production-v1

Stage 21 is the final roadmap stage. The release workflows and their supporting scripts were
scaffolded in project-bootstrap; this stage verifies every roadmap requirement against the actual
repository and closes the gaps addressable without a live GitHub Actions / EAS / Play Console run.

## Roadmap requirement ↔ repository evidence

| Roadmap requirement | Repository proof | Status |
| --- | --- | --- |
| QA workflow file `.github/workflows/release-qa-apk.yml` | File present (97→99 lines after this stage); parses as YAML with workflow_dispatch | Verified |
| QA source branch `qa` only | Step "QA branch gate": `if: github.ref_name != 'qa'` → error + exit 1 | Verified |
| QA Firebase/configuration only | Fail-closed `npm run validate:env -- qa` (fail-safe resolution: only explicit `prod` → prod); `EXPO_PUBLIC_APP_ENV: qa` | Verified |
| Automated checks before build | typecheck, lint, format check, **security audit (added this stage)**, tests, before `validate:env`/prebuild | Verified |
| Signed release `.apk` | `patch-gradle-signing.mjs` (QA keystore secrets) + `./gradlew assembleRelease` | Verified |
| Upload APK as artifact | `actions/upload-artifact@v4`, `if-no-files-found: error` | Verified |
| No automatic Google Play submission | No publish step in the workflow | Verified |
| PROD workflow file `.github/workflows/release-prod-aab.yml` | File present; parses; workflow_dispatch only | Verified |
| PROD source branch `prod` only | Step "PROD branch gate": `if: github.ref_name != 'prod'` → error + exit 1 | Verified |
| Production configuration only | Fail-closed `validate:env -- prod`; `EXPO_PUBLIC_APP_ENV: prod` | Verified |
| Checks before build | typecheck, lint, tests, **format check + security audit (added this stage)** | Verified |
| EAS production Android build | `npx eas-cli@latest build --platform android --profile production --non-interactive` | Verified |
| EAS build identifier/result reported | `scripts/report-eas-build.mjs` reads `eas-build.json`, requires an `id`, writes `GITHUB_STEP_SUMMARY` | Verified (script read; live run deferred) |
| No automatic Play submission | No publish step; runbook documents human review before submission | Verified |
| Promotion gate (PO approval) | README "Branching & approval flow" + "Release runbooks"; no workflow auto-merges/auto-publishes | Verified |
| QA/PROD isolation, wrong env impossible | Branch gates + fail-closed `validate:env` resolution rule (`!== 'prod'` → qa) | Verified |
| Automated tests for stage logic | No new business logic in Stage 21; all prior gates re-run green | Verified |
| Regression tests pass | `npm test` 505 tests / 91 suites green | Verified |
| No unapproved infra dependency | No new dependency, service, or network path added | Verified |

## ADDED: Security audit gates every pipeline

- ci.yml job `green-light` now 8 steps (security audit added after format check).
- release-qa-apk.yml job `build-qa-apk` now 19 steps (security audit added before env validation).
- release-prod-aab.yml job `build-prod-aab` now 12 steps (format check + security audit added before
  env validation).
- YAML parse check: `js-yaml` loads all three files; `npm run security:check` exits 0 on the current
  tracked tree.
- Property tested by inspection of the step order plus the Stage 19 sentinel-flagging test
  (a commit containing e.g. a private key block makes `security:check` exit non-zero, which now
  fails every pipeline before any build step).

## Deferred post-merge device/console activities (documented, not stubbed)

- First real execution of `Release QA APK` / `Release PROD AAB` (requires live GitHub Actions +
  repo secrets + EAS account). `validate:env`, `report-eas-build.mjs` parsing, and the signing/patch
  scripts are verified locally; a full build run is a release runbook step.
- On-device/emulator install validation and EAS build monitoring (requires EAS + device).
- Play Console track setup, submission, and rollback (requires the owned storefront/credentials).

## Gates (2026-09-24, all green, on `qa`)

- `npm run typecheck` — clean
- `npm run lint` — 0 problems
- `npm run format:check` — all files Prettier clean
- `npm test` — 505 tests / 91 suites pass
- `npx expo-doctor` — 21/21 checks passed
- `npm run validate:env -- qa` — OK (label=qa, project=wondersprout-759a5)
- `npm run security:check` — OK, no secrets in the tracked working tree
- `npx openspec validate release-production-v1 --type change` — change is valid
- Workflow YAML parse — all three workflows parse OK

No new dependencies/services/network, no `prod` branch activity.