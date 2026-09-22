# WonderSprout OpenSpec: 00-foundation-v1 — Foundation

## Status
Planned — specification-first, implementation staged through OpenCode Big Pickle.

## Objective
Product vision, target age, learning model, Firebase-first architecture, cost controls, privacy, monetization, AI boundaries, game engine, world system, animation, offline strategy, and OpenCode rules.

## Dependencies
None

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
- No implementation.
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

## Locked Architecture

### Mobile
- Expo + React Native + TypeScript
- Expo Router
- Zustand
- TanStack Query
- React Native Skia
- Rive
- Reanimated

### Firebase
- Authentication
- Cloud Firestore
- Storage
- Analytics
- Crashlytics
- Cloud Messaging
- App Check
- Remote Config when justified

### Optional Server Side
- Firebase Cloud Functions only when required.
- Gemini only through controlled server-side flows when required.

### Product Principles
- Game-first learning experience.
- One focused age band initially.
- Parent is the account owner/customer.
- Minimal child data.
- No public child profiles, child messaging, or unrestricted chat.
- No child-directed personalized advertising.
- Parent gate for purchases, settings, external links, deletion, and privacy controls.
- Offline-friendly gameplay.
- Data-driven content and reusable game engine.
- No competitive child ranking as a core loop.
- No psychological, medical, or diagnostic claims.

### Core Loop
Explore → Play → Learn → Earn → Build → Unlock → Grow

### Initial Skills
- Numeracy
- Reading/language
- Logic/problem solving
- Science/discovery
- Creativity

### Initial Games
- Monster Count
- Pattern Builder
- Memory Garden
- Word Adventure
- Science Lab

### Architecture Change Rule
Any new infrastructure provider, material backend/database change, mandatory AI gameplay dependency, or new recurring paid service requires a separate architecture-change specification and Product Owner approval.

## Git / Environment / Release Governance
- `qa` and `prod` are permanent protected branches.
- All stage implementation work lands in `qa` first.
- No direct development commits to `prod`.
- `prod` receives changes only through an explicit, Product Owner-approved `qa` → `prod` promotion.
- QA and PROD are separate runtime environments, with separate Firebase projects/configuration and separate build configuration.
- Environment selection must be explicit and validated; a QA build must not silently point at PROD and vice versa.
- CI/CD must never expose credentials in source, artifacts, or logs.
- Production release automation must not bypass Product Owner approval.

### Required GitHub Actions
- QA Release APK workflow: manual trigger, `qa` branch only, automated checks, signed release `.apk`, artifact upload, no Play Store publication.
- Production EAS AAB workflow: manual trigger, `prod` branch only, production configuration, Expo EAS Android `.aab` build, no automatic Play Store publication.
- Production workflow must verify the branch/ref before running.
- Signing, Firebase, and EAS secrets must be protected GitHub Secrets/environment secrets.
