## Context

WonderSprout is a greenfield children's learning app. The foundation review is complete and the locked architecture is fixed (see proposal.md - Why): Expo + React Native + TypeScript, Expo Router, Zustand, TanStack Query, React Native Skia, Rive, Reanimated, Firebase-first and cost-controlled, gameplay primarily on-device, data-driven content through a reusable engine, minimal child data, privacy-safe from first launch. There is no repository content today beyond the roadmap and this OpenSpec change. This design fixates _how_ Stage 01 stands up that foundation: the project shape, the native build story, the config/secrets model, the data-access boundary, and the quality gates. Requirement details live in the stage specs; this document records the technical decisions behind them.

## Goals / Non-Goals

**Goals:**
- A runnable Expo + RN + TS app at the repository root that launches on Android via a custom development build (expo-dev-client), with Expo Router as the entry point.
- Locked libraries (Zustand, TanStack Query, Skia, Rive, Reanimated) installed, mutually version-compatible, and loading.
- A guarded Firebase baseline: the `firebase` JS SDK installed and initialized only when env-provided config exists; the app runs without it and ordinary usage makes zero Firebase/network calls.
- An environment/secrets strategy with committed `.env.example`, gitignored locals, and privacy-safe defaults (no ad-ID, analytics disabled) active from first launch.
- A single data-access boundary serving versioned bundled content today with a clean seam for a future Firestore-backed provider.
- Enforced lint/format/typecheck/test gates plus a baseline CI workflow.
- Two permanent branches (`qa`, `prod`) with an explicit, manual Product-Owner approval gate; no automatic promotion or direct production deployment.
- QA/PROD build shells with explicit, build-time-validated selection and fail-safe isolation over ONE production Firebase backend (QA never publishes, promotes, or merges to prod).
- Manual release pipelines producing a signed QA release APK (PO verification artifact) and a PROD EAS AAB (Play Console submission) with protected signing and credentials.

**Non-Goals:**
- No game screens, no game engine, no production content, no auth, no notification wiring, no Cloud Functions, no Firebase collections, no Remote Config.
- No Crashlytics / App Check / FCM native wiring in this stage (they require native modules; deferred to their owning stages).
- No monorepo/workspace structure.
- No payment or subscription logic.
- No Android build in the automatic push/PR CI pipeline (green-light checks only); Android artifact builds happen solely in the two manual release workflows, conserving free-tier resources.
- No automatic anything in the qa→prod boundary: no auto-merge, no auto-publish, no auto-triggered production builds.

## Decisions

### 1. Expo app lives at the repository root
`package.json`, `app.json`, `tsconfig.json`, `app/`, `src/` at the root of `D:\RARK\AI Native\Projects\wondersprout`; the roadmap folder (`WonderSprout-OpenSpec-Roadmap-v1/`) and `openspec/` stay as-is.
- Rationale: one package, one lockfile, no workspace tooling — the simplest possible setup for an individual developer.
- Alternatives: Yarn/npm workspaces monorepo (rejected: complexity with zero current payoff); app in a nested `apps/mobile/` folder (rejected: adds indirection with no second package).

### 2. Scaffold with `create-expo-app` (default TypeScript + Expo Router template), npm
Use the official default template (TypeScript, Expo Router pre-wired), then prune demo content. npm is used and `package-lock.json` is committed.
- Rationale: the default template ships the canonical, mutually-compatible wiring of Expo Router, Babel, Metro, and TypeScript that is painful to hand-assemble; npm is Expo's supported default.
- Alternative: `expo-router` blank template (rejected: requires hand-wiring several supported modules).

### 3. Library versions resolved through `npx expo install`
All native libraries (Skia, Rive, Reanimated, Firebase-adjacent, dev-client, router peers) are installed with `npx expo install`, which pins versions compatible with the chosen Expo SDK. Names: `@shopify/react-native-skia`, `@rive-app/react-native`, `react-native-reanimated` (+ `react-native-worklets` if the resolved Reanimated major requires it, e.g. Reanimated 4), `expo-dev-client`, `zustand`, `@tanstack/react-query`, peer modules (`react-native-screens`, `react-native-safe-area-context`, `expo-linking`, `expo-constants`, `expo-status-bar`).
- Rationale: the Expo SDK ↔ RN ↔ native-module version matrix is the highest-risk part of bootstrap; `expo install` resolves it mechanically.
- Alternative: floating/latest versions (rejected: mid-stream native breakage).

### 4. Reanimated/Worklets Babel plugin handled by `babel-preset-expo`
For recent SDKs `babel-preset-expo` injects the Reanimated (or Worklets) plugin automatically when the package is installed. The implementation will verify the babel config and add the plugin entry explicitly only if the preset does not cover it.
- Rationale: avoids double-registering the plugin (a classic crash source) while keeping the build valid.
- Alternative: always hand-adding the plugin (rejected: version-dependent and redundant on current presets).

### 5. Firebase strategy: `firebase` JS SDK now; native modules only at their owning stages
Install the `firebase` JS SDK (modular). It supports Auth, Firestore, Storage, and Analytics from a pure-JS layer that works inside Expo dev builds with no native Firebase config plugins. Crashlytics, App Check (Play Integrity), and FCM require native modules (`@react-native-firebase/*`) and are intentionally deferred to the stages that own them (notifications, analytics/safety) — each will add its config plugin and require a rebuild.
- Rationale: keeps Stage 01 native-surface minimal (fewer build risks, faster builds), avoids configuring store-bound attestation before there is anything to protect, and matches "Firebase baseline" scope without over-installing.
- Trade-off: App Check is not meaningful until Firestore/Auth exist (Stage 02+); deferring it does not weaken any behavior in this stage.
- Alternatives considered: `@react-native-firebase/*` for everything now (rejected: heavy native surface, Firebase project needed up front); no Firebase package at all this stage (rejected: the stage spec requires a baseline and the guarded-init behavior is needed so later stages plug in cleanly).

### 6. Guarded Firebase initialization
`src/config/firebase.ts` reads resolved config values; when a required value is missing it returns a null app handle and the app surfaces a development-mode indicator (no throw at import time). All Firebase product references go through this module.
- Rationale: the app must boot and be fully testable with no Firebase project created — required for credential-independent development and for free-tier/cost discipline.
- Scenario coverage lives in `config-environment` spec (Firebase config absent/present).

### 7. Environment strategy: `EXPO_PUBLIC_*` env vars, committed `.env.example`, gitignored locals
- Se env example path: `.env.example` committed documenting `EXPO_PUBLIC_APP_ENV`, `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`, and `EXPO_PUBLIC_ANALYTICS_ENABLED` (privacy switch, default `false`).
- `.gitignore` ignores `.env`, `.env.*.local`, and any env file containing real values.
- Rationale: Expo inlines `EXPO_PUBLIC_*` at build time; the values are per-environment by choosing which env file (-derived) is present when building. Firebase web config is public, non-secret configuration by design — never treats it as a credential, and never lets real secrets into `.env.example`.
- Trade-off: changing env requires a rebuild for inlined values; acceptable and documented in the local dev workflow.

### 8. Privacy-safe defaults from first launch
Config module exposes `analyticsEnabled` defaulting to `false`; no advertising-identifier code paths exist anywhere in the app; analytics data collection is disabled unless an explicit non-child test environment sets `EXPO_PUBLIC_ANALYTICS_ENABLED=true`. This matches the foundation's child-directed privacy principle applied from the foundation stage onward.

### 9. Data-access boundary: one module, bundled provider today, remote seam tomorrow
Layout:
```
src/data/
  types/content.ts        minimal ContentPack/World/Game/Level/... types
  providers/ContentProvider.ts     interface (getContentPack, version)
  providers/BundledContentProvider.ts  reads bundled content pack; sync; offline
  bundled/content-pack.json        versioned snapshot (placeholder, NO production content)
  hooks.ts                 useContentPack() via TanStack Query (async wrapper, no network)
  index.ts                 facade returning the active provider (v1: bundled)
```
- All content access flows through `src/data/index.ts`. The interface + facade is the single seam where a Firestore-backed provider (Stage 12) is added later; consumers never import a provider directly.
- The bundled pack carries a snapshot `version` exposed through the boundary so future remote patches can be matched (see `data-access` spec).
- Only the shapes required for the boundary exist now; full content schema elaboration is Stage 05.
- TanStack Query is wired as the async/remote-ready hydration layer, but bundled reads resolve locally with no network (per `data-access` spec). `staleTime` defaults are set so local data never triggers refetch.

### 10. App structure
- `app/_layout.tsx`: root layout mounting the query provider, safe-area, config/prompt banner.
- `app/index.tsx`: placeholder home (no game/work flows).
- `app/smoke.tsx`: dev-only smoke screen rendering a Skia canvas, a Rive sample, and a Reanimated loop to prove the native stack loads; clearly marked disposable.
- `src/components/`, `src/config/`, `src/data/`, `src/state/` (minimal Zustand store exercising the pattern only), `src/lib/queryClient.ts`.

### 11. Quality gates and CI
- Scripts: `lint` (ESLint + `eslint-config-expo`), `format` (`prettier --write`)/`format:check`, `typecheck` (`tsc --noEmit`, strict), `test` (Jest + `jest-expo` + `@testing-library/react-native`).
- Tests cover the config module (env resolution, Firebase guard) and the bundled content provider (offline read, version) — the stage's pure logic.
- CI: `.github/workflows/ci.yml` runs on push/PR: `npm ci` → `lint` → `typecheck` → `test`. Android build is kept off the default CI path (free-tier minute discipline) and recorded as a manual, documented step.

### 12. Build workflow: local dev build + EAS profiles
- Local: `npx expo run:android` builds the dev client via a connected device/emulator (requires installed Android SDK/JDK per the chosen Expo SDK).
- `eas.json` with `development` (developmentClient, `distribution: internal`), `preview`, and `production` profiles; documented free-tier usage and local-build fallback.
- `expo-dev-client` is a hard requirement: Expo Go cannot run Rive's native module (skia/reanimated are present in Expo Go but Rive is not), so the custom dev build is the supported runtime.

### 13. Git topology: permanent `qa` and `prod` branches with a manual gate
`qa` is the default/integration branch: every feature branch (`feature/*`) and direct implementation lands there through normal review and merging. `prod` is a long-lived, protected release branch that only ever receives explicitly Product-Owner-approved promotions from `qa`. There is no automatic merge, no direct push to `prod`, and no pipeline that deploys production from `qa` or a feature branch.
- The promotion is a human action on explicit PO approval (e.g., an approved, recorded merge request `qa → prod`). CI never performs it, by design — the approval boundary is deliberately not machine-trusted.
- Branch protection on `prod` (no force-push, approval-record required) is configured in GitHub and documented in the README runbook.
- Rationale: the required verify → PO-approve → promote gate is a people/process control; the publication tooling must not be able to bypass it.
- Alternatives: auto-promotion tooling after green CI (rejected: violates the required manual approval gate); a single default branch (rejected: does not provide the QA/PROD separation the roadmap requires).

### 14. Environment separation: QA and PROD build shells on ONE production Firebase backend
WonderSprout uses exactly ONE Firebase project — the production backend (`wondersprout-759a5`). Both the QA APK and the production AAB use this same project configuration; the QA/PROD labels separate build shells (signing, publishing behavior), **not** the Firebase backend. No secondary Firebase project exists, and separation is never simulated by switching collections inside the project.
- **Selection mechanism:** per-build-shell configuration injected at build time. Local dev defaults to the QA label (gitignored `.env` carries the single production Firebase values, copied from `.env.example`). The QA release workflow injects `EXPO_PUBLIC_APP_ENV=qa`; the PROD workflow injects `EXPO_PUBLIC_APP_ENV=prod`; both use the same `FIREBASE_*` secrets.
- **Explicit validation (`scripts/validate-env.mjs`):** runs at the build entry points and asserts the expected build label (`qa` for QA workflows, `prod` for PROD workflows), the presence of all required Firebase fields, and that `projectId` equals the single production project `wondersprout-759a5`; any mismatch or missing value exits non-zero (fail safely). `src/config/env.ts` exposes the resolved label for runtime/indicator display.
- **Cross-build prevention:** each pipeline inlines the label it was dispatched for (never the other label), and the branch gate + env validation run first, so a QA APK can never masquerade as a PROD build and vice versa. The shared Firebase backend is the same production project by design.
- Rationale: explicit, build-time, fail-safe validation is the only isolation the CI/console can verify mechanically; a single production backend removes the QA/PROD project-split maintenance burden (two builds must genuinely be distinguishable only by label and signing).
- Alternatives: two separate Firebase projects (superseded: the Product Owner decision fixes ONE production project for WonderSprout; QA remains a testing/release-validation artifact that must never publish, promote, or merge to prod); runtime environment switching from a single in-app flag (rejected: fails the explicit build-time selection requirement and invites cross-connect); same project with prefixed collections (rejected explicitly by the roadmap).

### 15. Release pipelines (GitHub Actions)
- **`release-qa-apk.yml`** (manual `workflow_dispatch`, `qa` branch only):
  1. Abort unless `github.ref_name == 'qa'`.
  2. Run `npm ci`, `typecheck`, `lint`, `test`.
  3. Inject QA env values and validate (`EXPO_PUBLIC_APP_ENV=qa`).
  4. `npx expo prebuild --platform android` then `./gradlew assembleRelease` on a GitHub-hosted Ubuntu runner (Android SDK preinstalled) with the QA release keystore from GitHub secrets wired as the `release` signing config.
  5. Upload the signed APK via `actions/upload-artifact` as `wondersprout-qa-<version>-<buildNumber>-<sha>.apk`.
  - No Play publishing, no PROD config/secrets, fail-safe on missing QA config. Building on GitHub runners keeps QA off EAS quotas entirely.
- **`release-prod-aab.yml`** (manual `workflow_dispatch`, `prod` branch only):
  1. Abort unless `github.ref_name == 'prod'`.
  2. Checks as above.
  3. Inject PROD env values (protected secrets) and validate (`EXPO_PUBLIC_APP_ENV=prod`).
  4. `eas build --platform android --profile production --non-interactive`, authenticated with an `EXPO_TOKEN` GitHub secret; EAS-managed credentials sign the AAB.
  5. Report the EAS build identifier/URL in the job summary.
  - No auto-publish to Play; no auto-trigger; qa→prod promotion happens only on PO approval by a human.
- Rationale: manual triggers plus branch verification keep release actions deterministic; separating QA (GitHub runners) from PROD (EAS) places the exception-cost step exactly where the requirement defines it.
- Note: all workflows use least-privilege permissions (`contents: read`; no write token), so a workflow can never push, merge, or edit the repo.

### 16. Android signing strategy
- QA: a dedicated release keystore generated once and stored ONLY as GitHub Actions secrets (base64 keystore + passwords), decoded to a gitignored build path at workflow time. A stable signature lets QA APKs install as updates over each other. No key material in the repository and no developer needs it locally.
- PROD: EAS-managed credentials (Expo generates and stores the upload keystore; the corresponding upload key is supplied to Play App Signing later at Stage 21). No key material in the repository or CI.
- Local development always uses the debug keystore via `expo run:android`.
- Rationale: QA signature stability with zero keys at rest in the repo; EAS as the PROD signing authority keeps signing secrets out of CI.

### 17. Version and build numbering
`app.json` holds `expo.version` (user-facing semantic version, e.g., 1.0.0) and `expo.android.versionCode` (monotonically increasing build number used by Android installs and EAS). Release workflows read version + versionCode + commit SHA to name QA artifacts; the PROD AAB carries the same values at promotion time. A small maintenance script documents the bump procedure (version bumps happen on `qa` before a QA release so `prod` inherits consistent numbers).
- No paid or external versioning tools.

## Risks / Trade-offs

- **Expo SDK / RN / native-module version matrix (esp. Reanimated 3 vs 4 + Worklets)** → resolved via `npx expo install` and recorded at implementation time; `babel-preset-expo` handles the plugin; documented in Open Questions.
- **Build machine prerequisites (Android Studio/SDK/JDK, ~10–30 GB, first native build is slow)** → documented prerequisites and one-time setup steps in the app README; CI free-tier minutes conserved by not auto-building Android.
- **`EXPO_PUBLIC_*` inlining means env changes need a rebuild** → documented in local dev workflow; a single `.env.local` source of truth per machine.
- **Rive native code (and Skia on low/mid Android) can regress with SDK upgrades** → versions pinned via lockfile; smoke screen makes regressions visible immediately; Android-first perf budget tracked later (Stage 19).
- **Firebase JS SDK covers Auth/Firestore/Storage/Analytics but not Crashlytics/AppCheck/FCM** → expected and intentional (see Decision 5); native modules arrive with their owning stages and each triggers a rebuild.
- **Firebase availability** → the single production project (`wondersprout-759a5`) exists and hosts the Android app; guarded init keeps the app fully testable offline even if its config is later rotated (foundation: no Firebase collections, no ordinary network dependency).
- **Human approval gate is the only thing between qa and prod** → branch protection on `prod` plus the README runbook; no CI path can merge or push, so automation cannot bypass the gate.
- **Cross-build contamination (e.g., wrong label baked in)** → `validate-env` fails the build on label mismatch or when the single production `projectId` is missing/wrong; each pipeline injects only its own label and a device smoke check confirms the resolved app-environment label. QA and PROD share the one production Firebase project by design.
- **Missing/rotated GitHub Secrets (QA keystore, EXPO_TOKEN, env values)** → workflows fail safely on missing variables and upload nothing; the README documents the secrets inventory and rotation procedure (values never shown).
- **GitHub Actions / EAS free-tier minute consumption by release builds** → QA APKs build on GitHub Ubuntu runners (no EAS); PROD EAS builds are manual and rare; the automatic push/PR pipeline performs no Android builds.

## Migration Plan

Greenfield — no existing application to migrate. The repo is currently empty of app code, so the only rollback is discarding the scaffold (clean `git` history maintained from the first commit). CI and quality gates exist from the first commit so regressions are caught immediately.

## Open Questions

- Concrete Expo SDK version string: resolved at implementation time from the current `create-expo-app` default (defaults to latest stable); does not change the specs, approach, or task breakdown.
- Reanimated major (3 vs 4 / Worklets requirement): resolved by `npx expo install` for the chosen SDK; both are supported paths in this design.
- Whether to create the actual Firebase project during Stage 01: a credentials/developer action in the Firebase console, not repository code; the design keeps the app fully functional without it. When created, the single production project (`wondersprout-759a5`) is provisioned with only free-tier Spark defaults and hosts the Android app (`com.wondersprout.app`) used by both QA and PROD builds.
- End-to-end execution of the two release workflows requires a hosted GitHub remote plus the secret inventory (QA keystore, passwords, `EXPO_TOKEN`, per-environment values) and an Expo account — external credentials outside the repository. The code, configuration, and workflow files are authored and validated for structure now; live runs happen once those credentials are provisioned. Implementation proceeds without blocking on them, and the QA release for PO verification is produced on demand.