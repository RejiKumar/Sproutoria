# WonderSprout

A safe, ad-free, COPPA-friendly learning app for children. Children's play account lives in the
family device; remote play accounts arrive in a later stage. Stage 01 bootstraps the app project
that everything else builds on.

> **Branches and releases**: nothing in this project is automatic. People review, verify, and
> approve every step (see [Branching & approval flow](#branching--approval-flow)).

## Resolved platform versions (Stage 01)

| Layer           | Version                                  |
| --------------- | ---------------------------------------- |
| Expo SDK        | 57 (`expo@~57.0.24`)                     |
| React Native    | 0.86.3                                   |
| React           | 19.2.3                                   |
| TypeScript      | 6.0.3 (strict)                           |
| Zustand         | 5.0.15                                   |
| TanStack Query  | 5.103.2                                  |
| Skia            | `@shopify/react-native-skia@2.6.2`       |
| Rive            | `@rive-app/react-native@0.4.20`          |
| Reanimated      | 4.5.1 (+ `react-native-worklets@0.10.1`) |
| expo-dev-client | `~57.0.19`                               |
| Firebase JS SDK | 12.19.0 (modular, baseline only)         |

Resolve everything through `npx expo install` so versions stay SDK-aligned. Lockfile
(`package-lock.json`) is committed.

## Prerequisites

- Node.js **LTS** (this repo is developed with Node 24)
- npm (bundled with Node)
- Android Studio + Android SDK (used by the local device build)
- JDK 17 or newer
- git

## Setup (local = QA)

```bash
npm install
copy .env.example .env        # PowerShell: Copy-Item .env.example .env
```

`.env` carries **QA** values only. Local development always runs against the QA environment
(`EXPO_PUBLIC_APP_ENV=qa`); PROD values are never stored locally.

## Commands

| Command                                   | Purpose                                         |
| ----------------------------------------- | ----------------------------------------------- |
| `npm start`                               | Start the Expo dev server                       |
| `npm run android`                         | Start and open on Android                       |
| `npm run lint`                            | ESLint (eslint-config-expo)                     |
| `npm run format` / `npm run format:check` | Prettier write / verify                         |
| `npm run typecheck`                       | `tsc --noEmit` (strict)                         |
| `npm test`                                | Jest + jest-expo + Testing Library              |
| `npm run validate:env -- qa`              | Validate the resolved QA env (fail-safe)        |
| `npm run validate:env -- prod`            | Validate a PROD env (fail-safe)                 |
| `npm run version:bump -- patch`           | Bump `app.json` version + `android.versionCode` |

## Android dev build (custom dev build — required)

> **Expo Go is NOT used and is NOT compatible for this project.** Rive (and later the game
> engine) require a custom native dev build via `expo-dev-client`.

```bash
npx expo run:android      # builds and launches the dev client on a device/emulator
```

A physical device attached over adb works too; confirm with `adb devices`.

The generated `android/` folder is a build artifact (gitignored); re-run `npx expo run:android`
or `npx expo prebuild` to regenerate it.

### Windows/Linux native build troubleshooting

- **Rive CMake link failure**: `@rive-app/react-native` links `librive.so` with
  `-Wl,--no-undefined` but never adds libc++ to the link line, so the build fails with
  undefined symbols (`__cxa_guard_acquire`, `operator new`, `std::__ndk1::*`, …). The
  `scripts/patch-rive-android-cmake.mjs` script (run automatically in CI) injects
  `-lc++_shared` into `CMAKE_CXX_STANDARD_LIBRARIES`. If you rebuild manually after an
  `npm ci`, re-run `node scripts/patch-rive-android-cmake.mjs` first.
- If the rive Android module picks an incompatible CMake version, set
  `CMAKE_VERSION=<installed-version>` in the build environment (e.g. `3.30.5`) and restart
  the Gradle daemon (`./gradlew --stop`) after changing env vars.

## EAS

```bash
npx eas-cli login
eas.json: development | preview | production
```

- `development`: `developmentClient: true`, internal distribution (channels: `development`).
- `preview`: internal distribution (channel `preview`) for QA-style ad-hoc installs.
- `production`: store-distribution AAB (channel `production`), EAS-managed signing credentials.

## Environment matrix

| Where                  | Environment    | How it is set                                                |
| ---------------------- | -------------- | ------------------------------------------------------------ |
| Local dev              | QA             | `.env` (copied from `.env.example`)                          |
| `ci.yml`               | QA (not built) | green-light checks only — no env values needed               |
| `release-qa-apk.yml`   | QA             | GitHub secrets `QA_FIREBASE_*`, label `qa`                   |
| `release-prod-aab.yml` | PROD           | GitHub secrets `PROD_FIREBASE_*` + EAS secrets, label `prod` |

Environment resolution is fail-safe: any value other than `prod` resolves to `qa`, and
`scripts/validate-env.mjs` exits non-zero on a label mismatch or any missing field. A QA build
cannot carry PROD project values (`projectId` must be `wondersprout-qa`) and vice versa — the
smoke screen (`app/smoke.tsx`) shows the resolved runtime label.

## Branching & approval flow

Permanent branches:

- `qa` — default/integration branch. All development merges here.
- `prod` — protected. Merges from `qa` only, with recorded PO approval; no force-push.

Intended flow (steps are always manual, nothing is automatic):

```
feature/development → qa → automated tests (CI) → QA release APK
  → PO installs & verifies → PO approval (recorded)
  → qa → prod (manual, approval-gated) → production EAS AAB
```

## Secrets inventory

Secrets are never committed. Values live only in the places listed below.

| Secret                                                                                                                                                            | Location                            | Used by                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------- |
| `QA_FIREBASE_API_KEY`, `QA_FIREBASE_AUTH_DOMAIN`, `QA_FIREBASE_PROJECT_ID`, `QA_FIREBASE_STORAGE_BUCKET`, `QA_FIREBASE_MESSAGING_SENDER_ID`, `QA_FIREBASE_APP_ID` | GitHub Actions secrets (repo)       | `release-qa-apk.yml` env validation                                                |
| `QA_KEYSTORE_BASE64` (base64 of the QA release keystore), `QA_KEYSTORE_PASSWORD`, `QA_KEY_ALIAS`, `QA_KEY_PASSWORD`                                               | GitHub Actions secrets (repo)       | `release-qa-apk.yml` signing (`scripts/patch-gradle-signing.mjs`)                  |
| `PROD_FIREBASE_API_KEY` … `PROD_FIREBASE_APP_ID`                                                                                                                  | GitHub Actions secrets (repo)       | `release-prod-aab.yml` env validation                                              |
| `PROD_FIREBASE_*` under `EXPO_PUBLIC_FIREBASE_*` names                                                                                                            | EAS project secrets                 | production AAB build (inlined by Expo)                                             |
| `EXPO_TOKEN`                                                                                                                                                      | GitHub Actions secret (repo)        | `release-prod-aab.yml` EAS authentication                                          |
| PROD Android signing keystore                                                                                                                                     | EAS-managed credentials             | `eas build --profile production`; upload key remains reserved for Play App Signing |
| Firebase config (QA/PROD)                                                                                                                                         | Firebase console → project settings | end-to-end API wiring in later stages                                              |

Local generated artifacts (`keystores/`, `release-keystore.jks`, `service-account*.json`, `.env`,
`.env.prod`) are all gitignored.

## Release runbooks

### QA release APK

1. All work is merged to `qa`.
2. Dispatch **Release QA APK** manually on the `qa` branch.
3. Workflow: gates (typecheck/lint/test/format) → validates QA env (fail-closed) → `expo prebuild`
   → applies release signing from secrets → `./gradlew assembleRelease`.
4. Artifact: `wondersprout-qa-<version>-<versionCode>-<sha>.apk` (e.g.
   `wondersprout-qa-1.0.0-2-a1b2c3d4.apk`) — download from the run; it is **not** published to
   Play and nothing is uploaded on failure.

### PROD EAS AAB

1. PO approves the QA build (recorded).
2. Manual merge `qa → prod`.
3. Dispatch **Release PROD AAB** manually on the `prod` branch.
4. Workflow: PROD branch gate → gates → validates PROD env (fail-closed) →
   `eas build --profile production --non-interactive` (authenticated with `EXPO_TOKEN`). The EAS
   build id is reported in the run summary. No auto-publish, no auto-merge.

## Cost guardrails

- Firebase stays on the **Spark (free) tier** by default; no paid services are enabled.
- QA builds run on GitHub-hosted runners (no paid CI).
- PROD EAS builds only ever run on a manual, approval-gated release.
- No other backend providers are wired in; there is no custom server.

## Privacy-safe defaults

- No advertising-identifier code paths exist anywhere in the app.
- Analytics are **disabled by default**; they only activate with an explicit
  `EXPO_PUBLIC_ANALYTICS_ENABLED=true` for non-child/test environments.
- Ordinary startup makes **no Firebase network calls** — the app boots with Firebase inert
  (guarded initializer returns `null`) and shows a non-crashing "unconfigured" indicator in the
  root layout banner.
- Content reads go through the `src/data` boundary (bundled provider, offline-first); UI code
  never touches Firestore directly.
