## Why

WonderSprout is greenfield. The foundation review is complete (FOUNDATION STATUS: READY) and the locked architecture is fixed: Expo + React Native + TypeScript, Expo Router, Zustand, TanStack Query, Skia, Rive, Reanimated, Firebase-first, cost-controlled, on-device gameplay. There is currently no codebase at all — nothing can be built, tested, or verified until the project is stood up on that architecture with the correct native build setup, data-access boundary, and quality gates. Stage 01 exists so every later stage (auth, shell, content, engine, games) lands on a stable, testable, privacy-safe foundation instead of fighting tooling and native dependencies.

## What Changes

- Create an Expo + React Native + TypeScript app at the repository root using Expo Router as the entry point, with a minimal route scaffold (no auth, no game screens, no engine).
- Add a custom development build via `expo-dev-client` (Rive requires native code; Expo Go is NOT sufficient) with an Android-first workflow.
- Install and wire the locked libraries: Zustand, TanStack Query, React Native Skia, Rive React Native, Reanimated (versions pinned to the chosen Expo SDK's supported set).
- Install the `firebase` JS SDK and a guarded configuration module: Firebase initializes only when environment-provided config exists; the app starts and runs fully without it, and ordinary usage makes no Firebase network calls.
- Introduce an environment/configuration strategy (`EXPO_PUBLIC_*` env vars, committed `.env.example`, ignored `.env.*.local/`), with privacy-safe defaults enabled from first launch (no advertising-identifier collection; analytics data collection disabled by default).
- Introduce the repository/data-access boundary (`src/data/`) with a `ContentProvider` interface and a bundled/versioned content provider for v1; the boundary is the single seam where a future Firestore-backed provider or sync will plug in. TanStack Query is used for remote-ready reads; local bundled reads do not touch the network.
- Add lint (ESLint `eslint-config-expo`), formatting (Prettier), strict TypeScript type checking, and tests (Jest + `jest-expo` + React Native Testing Library) with a baseline CI workflow.
- Add build workflow configuration: EAS profiles (development / preview / production) plus the local `expo run:android` path, staying on the free tier.
- Establish a Git branching workflow with two permanent branches, `qa` and `prod`: all implementation lands on `qa`; `prod` receives only explicitly Product-Owner-approved promotions from `qa` (never automatic, never direct, no deployment from feature branches).
- Use exactly ONE Firebase project — the production backend — for both QA and PROD builds, with explicit build-time-validated QA/PROD build shells (label + required fields + single `projectId` asserted fail-safe). QA builds can never publish, promote, or merge to prod; local development selects the QA shell by default; CI selects QA; production builds select PROD.
- Add two manual GitHub Actions release workflows: `release-qa-apk.yml` (qa branch only, QA configuration only, type/lint/test + required Android checks, signed QA release APK uploaded as an identifiable artifact) and `release-prod-aab.yml` (prod branch only, PROD configuration with protected secrets, Expo/EAS production AAB, EAS build identifier reported, no auto-publish and no auto-merge).
- Add an Android signing strategy (QA keystore held only in GitHub secrets; PROD EAS-managed credentials; no key material in source control) and a version/build-number strategy that surfaces app version, build number, commit SHA, and environment in release artifacts.

## Capabilities

### New Capabilities
- `app-bootstrap`: Runnable Expo SDK + React Native + TypeScript app with Expo Router entry, minimal route scaffold, custom dev-client build, locked rendering libraries installed and loading on Android.
- `config-environment`: Environment-driven configuration and secret handling; guarded Firebase initializer; privacy-safe defaults enabled from first launch.
- `data-access`: Repository/data-access boundary with a versioned bundled content provider; no network dependency for ordinary reads; seam prepared for future Firestore synchronization.
- `quality-gates`: Enforced lint, format, type-check, and test commands plus a baseline CI workflow that gates the repository.
- `environment-separation`: QA and PROD as validated build shells over one production Firebase backend; environments never cross publish/promote; local development targets the QA shell.
- `release-workflows`: Permanent `qa`/`prod` branches with a manual Product-Owner promotion gate and two manual GitHub Actions pipelines producing the QA release APK and the PROD EAS AAB with protected signing and credentials.

### Modified Capabilities
- None. No existing capability specifications exist yet; this change introduces the first specs.

## Impact

- **Repo**: New Expo project at repository root (`package.json`, `app.json`, `tsconfig.json`, `app/`, `src/`, config files) plus `.github/workflows/ci.yml`, `.github/workflows/release-qa-apk.yml`, `.github/workflows/release-prod-aab.yml`, `scripts/validate-env.mjs`, `eas.json`, and `.env.example`. Git history is reorganized under the `qa` (default) and `prod` (protected) branches. Roadmap (`WonderSprout-OpenSpec-Roadmap-v1/`) and `openspec/` remain untouched.
- **Dependencies added**: `expo`, `react`, `react-native`, `expo-router`, `zustand`, `@tanstack/react-query`, `@shopify/react-native-skia`, `@rive-app/react-native`, `react-native-reanimated` (+ `react-native-worklets` if required by the pinned major), `firebase`, `expo-dev-client`, Expo Router peer modules (`react-native-screens`, `react-native-safe-area-context`, `expo-linking`, `expo-constants`, `expo-status-bar`), and dev tooling (`typescript`, `eslint` + `eslint-config-expo`, `prettier`, `jest` + `jest-expo`, `@testing-library/react-native`). No build/CI/backend provider beyond GitHub Actions + Expo EAS + Firebase.
- **Native/build implications**: Custom development build required (not Expo Go); autolinking of Skia/Rive/Reanimated/Firebase native code; Reanimated Babel plugin; Android-first build target; EAS profiles; signed Android release APK built on GitHub runners (QA) and EAS AAB (PROD).
- **Credentials (never in source control)**: GitHub Actions secrets hold QA keystore material, signing passwords, `EXPO_TOKEN`, the single production Firebase values (`FIREBASE_*`), and the base64 Android `google-services.json`; EAS holds PROD signing credentials; no service-account JSON, keystores, passwords, .env.prod, google-services.json, or prod env files are committed.
- **Removals/avoidance**: No game screens, no auth flows, no engine logic, no production content, no Cloud Functions, no other backend/provider, no paid services enabled, no Firebase collections created, no automatic promotion or publishing.