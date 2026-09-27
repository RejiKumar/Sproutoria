# WonderSprout OpenSpec: 19-performance-security-v1 — Performance & Security

## Status
Planned — specification-first, implementation staged through OpenCode Big Pickle.

## Objective
Low/mid-range Android profiling, memory, startup, animation FPS, Firebase usage, offline behavior, auth edge cases, content validation, and security rules.

## Dependencies
17-notifications-v1, 18-analytics-safety-v1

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
- Performance budgets and security acceptance criteria pass.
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

## Release Security Requirements
- Protect `qa` and `prod` branches according to the repository workflow.
- Production builds must originate from `prod` only.
- QA builds must originate from `qa` only.
- Verify environment configuration at build time and fail closed on missing/mismatched production configuration.
- Keep production Firebase, EAS, Android signing, and other release credentials in protected GitHub Secrets/environment secrets.
- Never commit service-account JSON, keystores, signing passwords, EAS tokens, or production `.env` files.
- Review GitHub Actions permissions using least privilege.
- Ensure CI artifacts and logs do not expose secrets.
- Validate that App Check, Firebase rules, and environment separation cannot be bypassed by selecting the wrong build configuration.
