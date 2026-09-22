# WonderSprout OpenSpec: 21-release-production-v1 — Production Release

## Status
Planned — specification-first, implementation staged through OpenCode Big Pickle.

## Objective
Production Firebase config, Play Console release configuration, signing, EAS profiles, testing tracks, monitoring, rollback, and release checklist.

## Dependencies
19-performance-security-v1, 20-polish-accessibility-v1

## Requirements
1. Implement only this stage and required dependencies.
2. Preserve the Firebase-first, cost-controlled architecture.
3. Keep gameplay/content data-driven.
4. Do not introduce a new paid service without an architecture-change spec.
5. Add automated tests for new business logic.
6. Handle loading, empty, error, offline, and retry states where relevant.
7. Keep ordinary gameplay primarily on-device.
8. Protect parent-only functionality with a parent gate.
9. Follow least-privilege Firebase security rules.
10. Keep child data minimal.
11. Optimize assets and rendering for Android-first performance.
12. Update documentation and environment examples when configuration changes.

## Non-Goals
- Do not implement later-stage product scope early.
- Do not create one hardcoded screen per game/question.
- Do not call AI for every gameplay interaction.
- Do not collect unnecessary child personal data.
- Do not add AWS, Railway, Supabase, Redis, or another backend provider.

## Acceptance Criteria
- Production release is reproducible and monitored.
- QA and PROD environments are isolated and the wrong environment cannot be selected by the normal release workflow.
- QA release APK workflow runs only from `qa` and produces an installable signed `.apk`.
- Production EAS workflow runs only from `prod` and produces the production Android `.aab`.
- `qa` → `prod` promotion requires explicit Product Owner approval and is not automatic.
- Automated tests for stage-specific logic pass.
- Existing regression tests pass.
- No unapproved infrastructure dependency is introduced.

## Testing
- TypeScript/type checking passes.
- Lint passes.
- Unit/component tests pass.
- Android build succeeds when applicable.
- Device validation is performed for user-facing stages.

## OpenCode Execution
- Read this spec and dependency specs before implementation.
- Inspect the repository before modifying it.
- Delegate independent work to subagents where useful.
- Implement, test, diagnose, and fix autonomously.
- Do not stop for clarification when requirements are already specified.
- Stop only for a genuine blocker, destructive ambiguity, unavailable credential, or Product Owner decision.
- Report changed files, tests, build result, known limitations, and acceptance evidence.

## Cost Guardrails
- Prefer Firebase no-cost services and device-local computation.
- Cloud Functions only when server-side execution is actually required.
- AI calls must be optional, bounded, and never mandatory for ordinary gameplay.
- Any recurring paid dependency requires documented need, expected usage, and a cheaper fallback.

## Required GitHub Release Workflows

### QA Release APK
The repository must contain a manually triggered workflow for QA release APK generation:
- workflow file: `.github/workflows/release-qa-apk.yml`
- source branch: `qa` only
- QA Firebase/configuration only
- automated checks before build
- signed release `.apk`
- upload APK as a GitHub Actions artifact
- no automatic Google Play submission

### Production EAS Android App Bundle
The repository must contain a separate manually triggered workflow:
- workflow file: `.github/workflows/release-prod-aab.yml`
- source branch: `prod` only
- production Firebase/configuration only
- automated checks before build
- Expo EAS production Android build
- resulting `.aab`
- EAS build identifier/result reported back to the workflow
- no automatic Google Play submission unless explicitly enabled by a later approved release procedure

### Promotion Gate
The required release sequence is:
1. Implementation is committed to `qa`.
2. QA checks and QA APK are produced.
3. Product Owner installs/tests/verifies the QA build.
4. Product Owner explicitly approves promotion.
5. `qa` is merged into `prod`.
6. Production EAS AAB workflow is manually triggered from `prod`.
7. Production artifact is reviewed before Play Console submission.

OpenCode must never bypass the Product Owner promotion gate.
