## 1. Project Scaffold

- [x] 1.1 Scaffold the Expo TypeScript app at the repository root with `create-expo-app` (default template: TypeScript + Expo Router), using npm
- [x] 1.2 Pin the Expo SDK to the current stable default and verify `package-lock.json` is committed
- [x] 1.3 Prune demo content from the template (example components/screens) while keeping the router entry and root layout
- [x] 1.4 Confirm `app.json` name/slug are WonderSprout-specific and the Android package (`com.wondersprout.app`) is set
- [x] 1.5 Initialize the repository as a git repo and commit the scaffolded baseline if not already a repo

## 2. Git Branching & Protection

- [x] 2.1 Set `qa` as the default/integration branch and create the permanent `prod` branch
- [ ] 2.2 Add `prod` branch protection (no force-push, approval-recorded merges from `qa` only) — blocked: requires the GitHub remote, applied at repo setup
- [x] 2.3 Document the required flow `feature/development → qa → automated tests → QA release APK → PO verification → PO approval → qa → prod → production EAS AAB` in the app README, explicitly stating nothing is automatic

## 3. Core Libraries & Native Build

- [x] 3.1 Install state/data libraries: `zustand` and `@tanstack/react-query` via `npx expo install`
- [x] 3.2 Install rendering libraries: `@shopify/react-native-skia`, `@rive-app/react-native`, and `react-native-reanimated` (+ `react-native-worklets` if the resolved Reanimated major requires it) via `npx expo install`
- [x] 3.3 Install `expo-dev-client` and confirm the babel config handles the Reanimated/Worklets plugin (add explicit plugin entry only if `babel-preset-expo` does not cover it)
- [x] 3.4 Install the `firebase` JS SDK (modular) via `npx expo install`
- [x] 3.5 Verify native modules autolink by running a local Android development build (`npx expo run:android`) on a device/emulator
- [x] 3.6 Record resolved versions (Expo SDK, React Native, Skia, Rive, Reanimated, expo-dev-client) in the README; confirm Expo Go compatibility is NOT assumed anywhere

## 4. Configuration, Secrets & Environment

- [x] 4.1 Create `src/config/env.ts`: typed accessor for `EXPO_PUBLIC_APP_ENV`, Firebase fields, and `EXPO_PUBLIC_ANALYTICS_ENABLED`
- [x] 4.2 Create `.env.example` documenting every variable (no real values)
- [x] 4.3 Update `.gitignore` to ignore `.env`, `.env.*.local`, all keystore files, service-account JSON, `google-services.json`, and production env files
- [x] 4.4 Create `src/config/firebase.ts`: guarded initializer that returns a null app handle when required config is missing and never throws at import time
- [x] 4.5 Add a development-mode indicator (non-crashing) when Firebase is unconfigured, surfaced in the root layout
- [x] 4.6 Ensure lint/typecheck/test resolve bundled JSON imports (e.g., `resolveJsonModule`, Jest transform)
- [x] 4.7 Add a secrets inventory to the README (where each secret lives; values never shown) covering GitHub Actions secrets, EAS credentials, and Firebase config

## 5. Environment Separation (one production Firebase backend)

- [x] 5.1 Define the single Firebase manifest (production project `wondersprout-759a5`; all six config fields) in `.env.example` documentation, used by both QA and PROD builds
- [x] 5.2 Create `scripts/validate-env.mjs`: asserts the expected build label (`qa`/`prod`), required fields, and the single production `projectId`; exits non-zero on mismatch/missing values
- [x] 5.3 Wire `validate-env` into build entry points (local run, QA workflow, PROD workflow) and the app's env resolution
- [x] 5.4 Confirm local development defaults to the QA shell (`.env` carries the single production Firebase values, copied from `.env.example`; `EXPO_PUBLIC_APP_ENV=qa`)
- [x] 5.5 Verify a QA build cannot carry the PROD label and vice versa (label validation + branch gates; smoke check shows the resolved build label); QA never publishes, promotes, or merges to prod
- [x] 5.6 Add `scripts/sync-google-services.mjs`: restores `android/app/google-services.json` from `GOOGLE_SERVICES_JSON_BASE64` (or a gitignored root copy) after `expo prebuild --clean`, validating the Android package (`com.wondersprout.app`) and project id

## 6. Data-Access Boundary

- [x] 6.1 Create `src/data/types/content.ts` with the minimal `ContentPack`, challenge, and metadata types required by the boundary (full schema elaborated in Stage 05)
- [x] 6.2 Create `src/data/providers/ContentProvider.ts`: typed interface exposing `getContentPack()` and snapshot `version`
- [x] 6.3 Create `src/data/bundled/content-pack.json`: versioned placeholder snapshot (NO production content, no later-stage data)
- [x] 6.4 Create `src/data/providers/BundledContentProvider.ts`: reads the bundled pack synchronously/offline and reports its version
- [x] 6.5 Create `src/data/hooks.ts`: `useContentPack()` via TanStack Query wrapping the provider with network-free resolution and no-refetch stale settings
- [x] 6.6 Create `src/data/index.ts` facade returning the active provider (v1: bundled); all content reads go through it and no UI code touches Firestore directly

## 7. App Shell & Smoke Screen

- [x] 7.1 Create `app/_layout.tsx`: root layout mounting the query client provider, safe area, and environment/config indicator banner
- [x] 7.2 Create `src/lib/queryClient.ts` with conservative defaults (`staleTime`/`gcTime`) so local data never triggers network refetch
- [x] 7.3 Create `app/index.tsx` placeholder home route (no auth, no games, no engine)
- [x] 7.4 Create `app/smoke.tsx` dev-only smoke screen rendering a Skia canvas, a Rive sample, and a Reanimated loop; marked disposable
- [x] 7.5 Add a minimal Zustand root store (`src/state/`) exercising the pattern without adding business stores

## 8. Privacy-Safe Defaults

- [x] 8.1 Ensure no advertising-identifier code paths exist anywhere in the app
- [x] 8.2 Default analytics data collection to disabled in config; enabled only via explicit `EXPO_PUBLIC_ANALYTICS_ENABLED=true` for non-child/test environments
- [x] 8.3 Verify no Firebase network calls are issued during ordinary startup and placeholder navigation

## 9. Quality Gates & CI

- [x] 9.1 Configure ESLint with `eslint-config-expo` and add a `lint` script
- [x] 9.2 Configure Prettier and add `format` / `format:check` scripts
- [x] 9.3 Enable strict TypeScript and add a `typecheck` script (`tsc --noEmit`)
- [x] 9.4 Set up Jest with `jest-expo` and `@testing-library/react-native`; add a `test` script
- [x] 9.5 Write tests for the config module (environment resolution, Firebase guard absent/present, env label validation)
- [x] 9.6 Write tests for the bundled content provider (offline read, version reporting) and the `useContentPack` hook (no network)
- [x] 9.7 Create `.github/workflows/ci.yml` on push/PR to `qa`: `npm ci`, `typecheck`, `lint`, `test` (green-light only; no Android build, least-privilege permissions)

## 10. Signing & Versioning

- [ ] 10.1 Provision the QA release keystore and store it ONLY as GitHub Actions secrets (base64 keystore + passwords); never in the repository — keystore generated locally (gitignored) + base64 mechanism in place; uploading to GitHub secrets blocked (no remote)
- [x] 10.2 Configure Gradle release signing from env-provided secrets in CI (decode to a gitignored path; release signingConfig)
- [x] 10.3 Configure PROD signing via EAS-managed credentials (upload keystore managed by Expo; upload key reserved for Play App Signing at Stage 21)
- [x] 10.4 Implement version/build-number handling: `app.json` `version` + `android.versionCode`, documented bump script, release artifact naming uses version + build number + commit SHA + environment

## 11. Release Workflows

- [x] 11.1 Create `.github/workflows/release-qa-apk.yml`: manual `workflow_dispatch`, `qa` branch gate (abort otherwise), QA label env inject + validate (single production Firebase backend), checks, `expo prebuild` + google-services sync + `gradlew assembleRelease` with the signing config, signed APK
- [x] 11.2 Ensure the QA workflow names the artifact `wondersprout-qa-<version>-<buildNumber>-<sha>.apk`, uses only the QA signing config and the shared production Firebase config, never publishes to Play, never promotes/merges to prod, and uploads nothing on failure
- [x] 11.3 Create `.github/workflows/release-prod-aab.yml`: manual `workflow_dispatch`, `prod` branch gate (abort otherwise), PROD label env inject + validate (single production Firebase backend), checks, `eas build --profile production --non-interactive` authenticated with `EXPO_TOKEN` secret, EAS build identifier reported in the summary
- [x] 11.4 Ensure the PROD workflow never uses the QA signing config, never auto-triggers on `qa` changes, never auto-publishes, and never merges branches
- [x] 11.5 Set least-privilege workflow permissions (`contents: read`; no write token) on `ci.yml`, `release-qa-apk.yml`, and `release-prod-aab.yml`
- [x] 11.6 Verify fail-safe behavior: missing/mismatched environment or secrets fails the workflow without partial artifact upload or secret leakage in logs

## 12. Build Workflow & Documentation

- [x] 12.1 Create `eas.json` with `development` (developmentClient, internal), `preview`, and `production` profiles
- [x] 12.2 Create an app-level `README.md`: prerequisites (Node LTS, Android Studio/SDK/JDK), setup (`npm install`, env files), run/test commands, Android dev-build steps, EAS usage, and the "custom dev build is required, not Expo Go" note
- [x] 12.3 Document in the README the environment matrix (local = QA default, CI = QA, prod builds = PROD), the branching/approval flowchart, the secrets inventory, and QA APK / PROD AAB release runbooks
- [x] 12.4 Document cost guardrails in the README (Firebase Spark/free-tier default, no paid services, QA built on GitHub runners, PROD EAS only on manual releases)

## 13. Acceptance Verification

- [x] 13.1 Run `lint`, `format:check`, `typecheck`, and `test` and confirm all pass on a clean run
- [x] 13.2 Build and launch the Android development build (`expo run:android`); home route renders; smoke screen shows Skia, Rive, and Reanimated working
- [x] 13.3 Confirm the app starts with Firebase unconfigured (guard/indicator path) and makes no network calls on ordinary startup
- [ ] 13.4 Confirm `qa` and `prod` branches exist, `prod` is protected, and no CI path can merge `qa` into `prod` — branches exist and no CI merge path exists (verified); `prod` protection blocked on GitHub remote
- [x] 13.5 Confirm the build-label resolution works for QA and PROD and `scripts/validate-env.mjs` fails on label mismatch, missing values, or a project id other than `wondersprout-759a5`
- [x] 13.6 Confirm the QA release workflow blocks non-`qa` dispatch, fails safely without QA config, and would produce an identifiable signed APK artifact (structural verification; live run requires the GitHub credentials)
- [x] 13.7 Confirm keystores, signing passwords, service-account JSON, `.env.prod`, google-services.json, and EAS tokens are absent from source control (scan)
- [x] 13.8 Confirm `.env.example` is committed and contains no real values
- [x] 13.9 Verify every requirement in the `app-bootstrap`, `config-environment`, `environment-separation`, `data-access`, `quality-gates`, and `release-workflows` specs is demonstrably satisfied and record acceptance evidence