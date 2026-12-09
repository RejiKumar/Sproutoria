# WonderSprout — Final Project Handover & Configuration Audit

Branch `qa` @ `c7a20cb` (Stage 21). `prod` untouched. Nothing pushed, released, merged, or
published. No secret values exposed in this document.

## 1. Project status

| Item                            | State                                                                                                                                                                        |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenSpec changes                | 22 changes, all tasks OK (00 bootstrap -> 21 release-production)                                                                                                             |
| Gates (last full run, Stage 21) | `test` **505 tests / 91 suites**, `typecheck`, `lint` 0 issues, `format:check`, `expo-doctor` 21/21, `validate:env -- qa`, `security:check`, `openspec validate` — all green |
| Platform                        | Expo SDK 57 (`expo@~57.0.25`), RN 0.86.3, React 19.2.3, TS 6.0.3 strict, expo-router typed routes, CNG (no committed `android/`)                                             |
| Package                         | `com.wondersprout.app`, version 1.0.0, versionCode 1, minSdk 24, targetSdk 36, `devClient: true`, scheme `wondersprout`                                                      |
| Backend                         | One Firebase project `wondersprout-759a5` used by **both** QA and PROD shells; label is fail-safe (`anything != prod -> qa`)                                                 |

Stage commits: `c7a20cb`(21) -> `6ec3935`(20) -> `feb5a66`(19) -> `f99d17d`(18) -> `2a58163`(17) ->
`6d3f0dd`(16) -> `db3f969`(15) -> `2320f64`(14) -> `88bdfd9`(13) -> `39bc1c9`(12).

## 2. Feature roadmap — what actually shipped

- **00 foundation / 01 bootstrap**: app scaffold, design tokens foundation, expo-dev-client, test harness, fail-safe env validation, branch model (`qa`/`prod`), cost guardrails.
- **02 auth**: parent email/password + optional Google sign-in, durable session, parent gate, <=3 child profiles (`slot0|slot1|slot2`, nickname/avatar/age-band only, no child accounts). Guarded/lazy — zero startup network.
- **03 shell**: Home/World/Play/Progress tabs + gated Parent route; reusable loading/empty/error/offline states.
- **04 design system**: tokens (colors/spacing/radii/typography/motion, WCAG-contrast-tested) + presentational components.
- **05 content model**: typed `ContentPack` (skills/worlds/games/levels/questions/rewards/characters/items/achievements/assets), runtime `validateContentPack`, offline bundled provider.
- **06 game engine**: pure, data-driven engine — one generic `app/play/[gameId]` screen; rules pick-one/pick-many/sequence/match/open; non-total timing; scoring; reward resolution.
- **07 first games**: five playable games as seed data through the engine.
- **08 world**: seeded WonderSprout Grove; placeable items, rewards unlock placements.
- **09 progression/rewards**: stars/XP/bests/achievements persist (Zustand->AsyncStorage at the time), deterministic unlock rules.
- **10 child profile**: per-child progression + preferences, home profile card.
- **11 parent dashboard**: read-only per-child session log, skills/games/7-day trends/recommendations/world progress, all on-device.
- **12 offline & sync**: SQLite-first (schema v1: children/progression/sessions/content_meta/sync_meta/outbox), outbox drained single-flight by SyncCoordinator, idempotent Firestore writes (`parents/{uid}/...`), RNFirebase replaces the removed JS SDK, startup stays network-free.
- **13 animation/character**: motion tokens + Reduce Motion, celebration overlay (Skia/Rive seams), character sprites with safe fallbacks (0 `.riv` files shipped).
- **14 content management**: remote aggregate pack (`content/pack-en`), SQLite cache (schema v2 `content_packs`), semver/hash chain, `npm run content:publish`.
- **15 adaptive**: deterministic `recommendLevel` (first/next/practice/review), mastery model, explainable copy.
- **16 monetization**: `premium?` flag on games/characters, billing seam + parent shop — **inert** (DisabledBillingProvider even with flag on), child-facing lock screen + badges.
- **17 notifications**: parent weekly-summary reminder seam + policy engine — **inert**.
- **18 analytics/privacy/safety**: privacy-first analytics seam (three-gate), parent privacy center with erase flow, content child-safety review, inert App Check, least-privilege `firestore.rules`.
- **19 performance/security**: measured budgets, inert perf-metrics seam, single-flight idle deferral, deterministic capped backoff, automated secret audit (`security:check`).
- **20 polish/a11y**: a11y announcement seam, inert haptics seam, responsive breakpoints, enriched labels.
- **21 release**: secret gate + format parity in all pipelines, release invariants verified, evidence recorded; device/console activities deferred to runbooks.

## 3. Navigation & screen inventory (verified from source)

- **Root** (`app/_layout.tsx`): `ReduceMotionProvider` -> `QueryClientProvider`(`@/lib/queryClient`) -> Stack. Sibling: `EnvBanner` + `StatusBar`. Startup: SQLite open+migrate -> `bootstrapContent(repos)` -> (if signed in) `hydrateProgressStore`, `pullAppChildren`, background `refreshAppContent`; `markStartup()` -> `deferUntilIdle(markInteractionsIdle)` -> `markBooted()` + `initializeAuth()`. **No auth gating or splash at root; no `SafeAreaProvider` mounted anywhere** (Screen/EnvBanner do call `useSafeAreaInsets`).
- **Tabs** (`app/(tabs)/`): `index` Home (child profile card + start CTA), `play` (game cards + recommendation notes + locked/premium badges), `progress` (XP/stars, per-game bests, achievements, skills), `world` (seeded world + placements + play list). All read the active child; loading/empty/error+retry states.
- **Stacks**: `play/[gameId]` (generic engine screen: start -> answer -> feedback -> celebrate -> complete; premium lock) and `parent` (gate -> sign-in | dashboard + child list + shop + reminders + privacy center + content status) and `sign-in`.
- **Design-system components**: `Screen`, `Text`, `Button`, `Card`, `AvatarBadge`, `PressedScale`; state views; `GameScreen`, `ParentDashboard`, `WorldMap`, `ChildProfileCard`, `OfflineBanner`, parent shop/reminders/privacy-center/content-safety/content-status.

## 4. Domain & content inventory (bundled `wondersprout-seed-v3`, v0.3.0, en)

- **Skills (5)**: Numeracy, Reading & Language, Logic & Problem Solving, Science & Discovery, Creativity.
- **Games (5, kind-typed, all free)**: Monster Count (numeracy, pick-one), Pattern Builder (logic+creativity, sequence/pick-one), Memory Garden (logic, match/pick-one), Word Adventure (reading, pick-one/open), Science Lab (science, pick-many/pick-one). 2 levels each (10 total, 3–5 Qs/level), 38 questions.
- **Rewards (11)**: Star Coins (currency), badges Counting Buddy / Pattern Maker / Garden Keeper / Word Wizard / Little Scientist, collectibles Shiny Number Coin / Rainbow Pattern Coin / Golden Bloom / Letter Gem / Sparkling Drop.
- **Items (10)**: Welcome Gateway + 4 free (Sunny Hammock, Garden Lantern, Lily Pad, Stargazer Stone) + 5 unlocked by badges (Counting Lamp, Pattern Tree, Memory Bud, Word Arch, Science Fountain). World = WonderSprout Grove, zones meadow/garden/pond (items carry `zone`).
- **Characters (6)**: Flower, Ladybug, Sun, Caterpillar, Leaf, Raindrop (`assetId: null`, emblem fallback).
- **Achievements (4)**: Bright Start, Treasure Finder, Star Perfectionist, Explorer.
- **Persistence**: SQLite tables `children`, `progression`, `sessions`, `content_meta`, `sync_meta`, `outbox`, `content_packs` (v2). AsyncStorage-only keys still in use: `wondersprout/preferences/v1`, `wondersprout/notifications/v1`, `wondersprout/privacy/v1` (+ Firebase Auth durable persistence).
- **Cloud paths** (`src/sync/cloudGateway.ts`): `parents/{uid}/children/{childId}`, `parents/{uid}/sessions/{sessionId}`, `parents/{uid}/meta/progression`; content aggregate `content/pack-en`. No Storage/Functions/RemoteConfig/Messaging calls anywhere.
- **Analytics allowlist (9 events)**: app_start, parent_area_opened, content_updated, session_completed, child_added, child_removed, reminder_toggled, privacy_option_changed, local_data_erased — params only `env|result|count|version`. Zero production call sites (seam only).

## 5. Inert vs active feature seams (env-gated)

| Seam                                                     | Default | Current behavior even when flag=true                                                           |
| -------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------- |
| Analytics (`EXPO_PUBLIC_ANALYTICS_ENABLED`)              | false   | no-op; needs service + parent opt-in                                                           |
| Billing (`EXPO_PUBLIC_BILLING_ENABLED`)                  | false   | disabled provider; **flag has no wiring**                                                      |
| Notifications (`EXPO_PUBLIC_NOTIFICATIONS_ENABLED`)      | false   | inert service; **flag has no wiring**                                                          |
| App Check (`EXPO_PUBLIC_APP_CHECK_ENABLED`)              | false   | inert provider; **flag has no wiring**                                                         |
| Performance metrics (`EXPO_PUBLIC_PERF_METRICS_ENABLED`) | false   | records in-memory marks, no network                                                            |
| Haptics (`EXPO_PUBLIC_HAPTICS_ENABLED`)                  | false   | no-op; `expo-haptics` deliberately NOT installed                                               |
| Content safety review                                    | —       | **ACTIVE** (parent screen), 8 scanner fields, 9 banned terms, 11 monetization terms, URL check |

## 6. Configuration audit (repo = source of truth)

| File                                 | Purpose / current value                                                                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app.json`                           | app config; **no `expo.android.googleServicesFile`** (see A1) — committed state                                                                     |
| `eas.json`                           | profiles development/preview/production, EAS signing, `appVersionSource: local`, submit stub                                                        |
| `firebase.json`                      | points Firestore rules at `firestore.rules`                                                                                                         |
| `firestore.rules`                    | least-privilege; `parents/{uid}` owner-only, everything else denied (no `content` rule — see A3)                                                    |
| `scripts/`                           | validate-env, security-audit, sync-google-services, patch-gradle-signing, patch-rive-android-cmake, report-eas-build, bump-version, content/publish |
| `.env.example`                       | 6 required `EXPO_PUBLIC_FIREBASE_*` + `APP_ENV`, 6 flag keys, optional `GOOGLE_CLIENT_ID`                                                           |
| `.gitignore`                         | `.env*` (keep `!.env.example`), `/android`, `/ios`, keystores, service accounts, `google-services.json`, logs                                       |
| `babel`/`jest`/`tsconfig`/`prettier` | standard Expo-strict setup (`@/* -> ./src/*`)                                                                                                       |
| Uncommitted local artifacts          | `google-services.json` (untracked, valid project/package/api-key; **`oauth_client: []`**) + QA log files — not in git                               |

## 7. Android / Google Play configuration

- Play Console entry **does not exist yet** — app never built for store, never uploaded.
- Local `google-services.json` exists but has **no type-3 OAuth client** -> Google parent sign-in on Android is incomplete until a client (with app SHA-1) is added in Firebase.
- **Blocking prebuild defect (A1)**: `@react-native-firebase/app` throws during `expo prebuild` unless `expo.android.googleServicesFile` is set **and** the root file exists **before** prebuild. Both the QA workflow (prebuild -> then decode `GOOGLE_SERVICES_JSON_BASE64`) and local `npx expo run:android` hit this. Observed error: `Path to google-services.json is not defined...`.

## 8. Secrets & credentials checklist

Names only. Everything not listed as set still needs to be created in the right external console.

| Secret                                                                              | Location                | Used by                                           | Set?       |
| ----------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------- | ---------- |
| `FIREBASE_API_KEY/AUTH_DOMAIN/PROJECT_ID/STORAGE_BUCKET/MESSAGING_SENDER_ID/APP_ID` | GH secrets              | qa + prod workflows                               | console    |
| `EXPO_PUBLIC_GOOGLE_CLIENT_ID`                                                      | `.env` + GH secret      | Google sign-in                                    | optional   |
| `GOOGLE_SERVICES_JSON_BASE64`                                                       | GH secret               | qa workflow (post-prebuild — in conflict with A1) | console    |
| `QA_KEYSTORE_BASE64/QA_KEYSTORE_PASSWORD/QA_KEY_ALIAS/QA_KEY_PASSWORD`              | GH secrets              | qa signing                                        | console    |
| `EXPO_TOKEN`                                                                        | GH secret               | prod EAS                                          | console    |
| `EXPO_PUBLIC_FIREBASE_*` copy                                                       | EAS project secrets     | prod AAB env                                      | console    |
| PROD keystore                                                                       | EAS-managed credentials | `eas build --profile production`                  | console    |
| `security:check`                                                                    | automated               | all pipelines                                     | OK (green) |

## 9. CI/CD configuration

- **`ci.yml`** (push/PR to `qa`): typecheck, lint, format, security, tests — green-light only, no build.
- **`release-qa-apk.yml`** (manual, `qa`-gate): gates -> validate `qa` -> `prebuild` -> sync g-services -> Rive CMake patch -> QA signing -> `assembleRelease` -> upload APK. **Blocks on A1** in its current ordering.
- **`release-prod-aab.yml`** (manual, `prod`-gate): gates -> validate `prod` -> `eas build --profile production`, build id reported. No publish.
- Branch model: `qa` (default) <=> `prod` (protected, merge-only, PO approval). Nothing automatic.

## 10. Local development setup

`npm install` -> `Copy-Item .env.example .env` (QA label) -> `npx expo run:android` (custom dev client; **Expo Go incompatible**). Runbooks include the Rive CMake link fix and `CMAKE_VERSION` troubleshooting. Note: `ANDROID_HOME` currently points to non-existent `D:\Android\Sdk`; real SDK at `C:\Users\R A R K\AppData\Local\Android\Sdk` — set `ANDROID_HOME`/`ANDROID_SDK_ROOT` before any native build.

## 11. Production setup — remaining manual actions

- **A1 — fix prebuild/`googleServicesFile`** (blocker for CI **and** local `run:android`).
- **A2 — Firebase OAuth/SHA-1 / type-3 client** for Google sign-in on Android.
- **A3 — reconcile `firestore.rules`** (Stage 14 `content` read rule vs Stage 18 deny-all) and **deploy** rules (`npx firebase deploy --only firestore:rules --project wondersprout-759a5`).
- **A4 — first real builds**: first QA APK from GH Actions (unblocks A1 verification), install on the OnePlus EB2101 (stale 2026-09-22 dev client will crash: `Native module NativeRNFBTurboApp is not registered` — rebuild required), emulator passes (AVDs: `Pixel_10_Pro_XL`, `Samsung_A9_Tablet`).
- **A5 — Play Console**: account, app, track, internal testing; AAB via PROD workflow.
- **A6 — performance budget pass** on a low-end device against `src/performance/budgets.ts`.

## 12. Dependency map & test matrix

- **Test surface**: 505 tests/91 suites must stay green after future work; jest-expo + RNTL; mocks for reanimated/worklets/skia/rive; in-memory SQL engine for db tests.
- **Dependency discipline**: pin via `npx expo install`; `allowScripts` whitelist in `package.json` for skia/firebase-util/protobufjs/unrs-resolver; lockfile committed.
- **Gate commands** (exact): `npm run typecheck` · `npm run lint` · `npm run format:check` · `npm test` · `npm run validate:env -- qa|prod` · `npm run security:check` · `npx expo-doctor` · `npx openspec validate`.

## A — Already complete

All 22 stages implemented, gated, and committed; secret audit automated; release workflows audited and invariants recorded; unused/Roadmap docs kept out of git.

## B — Must configure manually (external consoles; nothing can create these from this repo)

Play Console app + signing, Google OAuth/SHA-1 type-3 client, GitHub secrets and EAS secrets values, Firebase rules **deploy**, and the code/config items in section 11 (A1/A3 need an engineer; A2 is console-only).

## C — Chronological release checklist (from `qa`)

1. A1 fix -> local `npx expo run:android` on emulator/device -> gates green -> commit on `qa`.
2. First QA APK dispatch -> install/verify on OnePlus EB2101 (replaces the stale dev client).
3. A3: merge `content` read rule into `firestore.rules` + deploy. A2: Firebase OAuth client.
4. PO approval -> manual `qa -> prod` merge -> PROD EAS dispatch -> human review -> Play submission.
