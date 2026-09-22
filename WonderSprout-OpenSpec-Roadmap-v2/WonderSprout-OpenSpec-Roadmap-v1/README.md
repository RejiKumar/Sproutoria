# WonderSprout OpenSpec Roadmap

This is the source-of-truth roadmap for WonderSprout implementation with OpenCode Big Pickle.

## Execution order
Implement in numeric order. A stage starts only after its dependencies are accepted and the repository is passing.

- 00-foundation-v1
- 01-project-bootstrap-v1
- 02-auth-parent-child-v1
- 03-app-shell-navigation-v1
- 04-design-system-v1
- 05-content-model-v1
- 06-game-engine-v1
- 07-first-games-v1
- 08-world-building-v1
- 09-progression-rewards-v1
- 10-child-profile-v1
- 11-parent-dashboard-v1
- 12-offline-sync-v1
- 13-animation-character-v1
- 14-content-management-v1
- 15-adaptive-learning-v1
- 16-monetization-v1
- 17-notifications-v1
- 18-analytics-safety-v1
- 19-performance-security-v1
- 20-polish-accessibility-v1
- 21-release-production-v1

## Global rules
- OpenSpec is the source of truth.
- OpenCode Big Pickle is the implementation/orchestration agent.
- Do not implement future-stage scope early unless required as a dependency.
- Do not add infrastructure providers without an architecture-change spec.
- Keep gameplay data-driven.
- Keep ordinary gameplay primarily on-device.
- Keep AI optional and bounded.
- Keep child data minimal and parent-controlled.
- Every stage must provide tests and acceptance evidence.

## Git / Environment / Release Workflow

### Branches
- `qa` is the integration, QA, and Product Owner verification branch.
- `prod` is the production branch.
- No direct development commits to `prod`.
- All completed stage implementation work is committed to `qa` first.
- `qa` is the only branch used for normal development/integration.
- Promotion from `qa` to `prod` requires explicit Product Owner approval after QA verification.
- Never automatically merge `qa` into `prod`.

### Environments
Maintain two isolated environments:
- QA: QA Firebase project/configuration and QA build configuration.
- PROD: Production Firebase project/configuration and production build configuration.

QA builds must never use production Firebase resources. Production builds must never use QA Firebase resources. Environment selection must be explicit and validated at build time.

### GitHub Actions
Maintain two separate Android release workflows:
1. QA release APK: manually triggered from `qa`, runs checks, builds a signed release `.apk`, and uploads it as a GitHub Actions artifact. It must not publish to Google Play.
2. Production EAS AAB: manually triggered only from `prod`, verifies the `prod` ref, runs checks, invokes Expo EAS for the production Android `.aab`, and reports the resulting EAS build. It must not automatically publish to Google Play unless a later release specification explicitly enables submission.

Production credentials, signing credentials, Firebase configuration, and EAS authentication must be stored as protected GitHub Secrets/environment secrets and never committed to source control.

### Promotion Flow
`feature/development -> qa -> automated QA checks -> QA APK -> Product Owner verification/approval -> qa merge to prod -> production EAS AAB -> Google Play Console`

The Product Owner approval is the gate between QA and production. OpenCode must not bypass this gate or deploy production automatically.
