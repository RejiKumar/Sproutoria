# WonderSprout OpenSpec: 01-project-bootstrap-v1 — Project Bootstrap

## Status
Planned — specification-first, implementation staged through OpenCode Big Pickle.

## Objective
Expo/RN/TypeScript project, routing, state/data libraries, Firebase baseline, Skia/Rive/Reanimated, linting, formatting, tests, environment handling, and CI.

## Dependencies
00-foundation-v1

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
- App launches and baseline checks pass.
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

## Git / Environment / CI Requirements

### Branching
- Establish and document permanent `qa` and `prod` branches.
- All implementation commits for every stage must land in `qa` first.
- No direct development commits to `prod`.
- `qa` is the integration and Product Owner verification branch.
- `qa` → `prod` promotion requires explicit Product Owner approval after QA verification.
- Do not implement automatic `qa` → `prod` merging.

### Environment Separation
Create explicit QA and PROD environment configuration.

QA must use:
- QA Firebase project/configuration
- QA app/build configuration
- QA-safe credentials/secrets

PROD must use:
- Production Firebase project/configuration
- Production app/build configuration
- Production credentials/secrets

The configuration system must make accidental cross-environment use difficult and detectable. No production secret may be committed to source control or exposed in logs.

### GitHub Actions
Create two separate workflows:

1. `.github/workflows/release-qa-apk.yml`
   - Manual `workflow_dispatch` trigger.
   - Only runs for `qa`.
   - Validates the branch/ref.
   - Runs typecheck, lint, tests, and required Android checks.
   - Builds a signed QA release `.apk` suitable for manual/device testing.
   - Uses QA configuration only.
   - Uploads the APK as a GitHub Actions artifact.
   - Does not publish to Google Play.

2. `.github/workflows/release-prod-aab.yml`
   - Manual `workflow_dispatch` trigger.
   - Only runs for `prod`.
   - Validates the branch/ref.
   - Runs required checks.
   - Uses production configuration only.
   - Authenticates to Expo/EAS using protected GitHub Secrets.
   - Runs the production Android EAS build and produces `.aab`.
   - Reports the EAS build identifier/result.
   - Does not automatically submit to Google Play.

The exact Android signing/build mechanism for the QA APK may be selected during the Stage 01 proposal, but it must produce a signed release APK and remain compatible with the Expo/native-module setup. Production Android App Bundle generation must use Expo EAS as specified above.

### Required Secrets / Protected Configuration
- Expo/EAS authentication must be stored in GitHub Secrets or protected GitHub Environment secrets.
- Android signing credentials must never be committed.
- Firebase configuration must be environment-specific.
- Admin/service-account credentials must never be shipped in the client application.
- CI logs must not print secrets.

### Repository / Data Access Boundary
Stage 01 must define a thin repository/data-access boundary that keeps bundled gameplay content, local state, and future Firestore synchronization replaceable without coupling the UI/game engine directly to Firebase listeners.
