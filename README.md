# Sproutoria

**Learn. Explore. Create. Grow.**

> **Naming.** The product a child sees is **Sproutoria**. The internal identifiers are deliberately
> _not_ renamed and keep their historical form: the Android package stays `com.wondersprout.app`, the
> single Firebase project stays `wondersprout-759a5`, and persisted storage keys keep the
> `wondersprout/` prefix. Each of those is load-bearing for installed builds and existing local data,
> and none of them is visible to a child, so renaming them would be all risk and no user benefit. The
> visible name is a single token source (`src/theme/brand.ts`); a screen that hard-codes a product name
> fails `brand-sources.test.ts`.

A safe, ad-free, COPPA-friendly learning app for children. Children's play account lives in the
family device; remote play accounts arrive in a later stage. Stage 01 bootstrapped the app project;
Stage 02 adds parent authentication and a minimal, parent-owned child profile model that the game
and dashboard stages build on; Stage 03 adds the app shell (Home/World/Play/Progress tabs plus a
gated Parent route) with reusable loading, empty, error, and offline-aware states; Stage 04 layers
the design system (tokens + presentational components) over that shell. Stage 05 locks the typed
content model — worlds, skills, games, levels, questions, rewards, characters, world items,
achievements, and assets — that the game, world, and progression stages render from. Stage 06 adds a
reusable, data-driven game engine that plays any authored game through one generic screen. Stage 07
seeds the first five playable games — Monster Count, Pattern Builder, Memory Garden, Word Adventure,
and Science Lab — as pure content data through that engine. Stage 08 turns the World tab into a
data-driven child world — zones with placeable items that unlock and visibly appear when the child
earns gameplay rewards — kept in memory for this stage. Stage 09 makes progression real: stars, XP,
per-game/level bests, collected rewards, achievements, and per-skill practice persist on-device in a
Zustand store backed by AsyncStorage, unlock rules become deterministic, and the Progress tab
surfaces it all — while gameplay stays completely on-device with no network calls. Stage 10 scopes everything
to the active child: Home presents a child-facing profile card (avatar, nickname, age band), the
persisted progression store now records per child (legacy anonymous payloads are discarded),
child preferences — currently the selected world — persist on-device per child, and the World tab
renders the active child's selected world and collected rewards. Stage 11 adds a read-only parent
dashboard: a bounded per-child session log feeds activity, skills practiced, games completed,
seven-day trends, deterministic recommendations, and world progress — all derived on-device inside
the gated parent area, with no new services, analytics SDKs, or Firestore changes. Stage 12 makes
the app local-first: SQLite is the durable on-device database for children, progression, and sessions;
writes land on-device immediately, cloud writes flow through a persisted outbox drained by a
single-flight sync coordinator with idempotent Firestore writes and a bounded conflict policy, and
offline/retry state comes from real sync outcomes — ordinary gameplay never waits on the network.

> **Branches and releases**: nothing in this project is automatic. People review, verify, and
> approve every step (see [Branching & approval flow](#branching--approval-flow)).

## Stage 10: child profile & per-child session

- **Child domain** in `src/child/`: `avatarMeta` maps the curated avatar ids to a stable label and
  initial (unknown ids fall back to a neutral "Buddy"/"B"), and `preferences.ts` holds
  `ChildPreferences` with `normalizePreferences` (safe defaults) plus `selectedWorldFor(pack,
prefs)` — the known selected id wins, otherwise the pack's first world, otherwise null.
- **Per-child progression store** (`src/state/progressionStore.ts`, same key
  `wondersprout/progression/v1`): state is now `progressByChild` — `recordOutcome`/`recordResult`
  write only under the given child id (no id = no-op), `selectChildProgress` (null/missing → empty),
  `hasCollectedReward`. The merge guard accepts only `{ progressByChild }`; a legacy `{ progress }`
  shared payload is discarded, never assigned to a child.
- **Per-child preferences store** (`src/state/preferencesStore.ts`, key
  `wondersprout/preferences/v1`): `setSelectedWorld(childId, worldId|null)` persists the selected
  world on-device, keyed per child, with no Firestore or network access; malformed stored payloads
  normalize to defaults.
- **Home profile card** (`src/components/ChildProfileCard.tsx`): the active child's avatar badge
  (initial in an id-seeded color), nickname, age band, their world (or "A world is on its way"), and
  a Start CTA that opens the Play tab. Home keeps its loading/error/empty states — no active child
  still shows the setup prompt with a link to the parent area.
- **World / Progress / Play tabs** now all read the active child via `selectChildProgress` /
  `selectPreferences` (wrapped in `useShallow` for stable snapshots); the World tab renders the
  selected world and the child's collected rewards through the Stage 08 `buildWorldState` contract;
  `app/play/[gameId].tsx` records each session under the active child id.

## Stage 11: parent dashboard

- **Bounded session log** (`src/progression/`): completed plays now append a minimal session entry
  (`gameId`, `gameName`, `stars`, `xp`, `completedAt`) to `ProgressionState.sessions`, keeping only
  the most recent 20 (`MAX_SESSION_LOG`). The persisted payload key/version are unchanged; hydration
  defaults a missing or malformed `sessions` field to an empty list so older payloads load cleanly.
- **Dashboard domain** in `src/dashboard/` — pure, read-only derivations with injected `now`:
  `childSummary` (totals, plays, session count, recent sessions newest-first), `skillsPracticed`
  (name/plays/accuracy from `correct/total`), `gamesCompleted` (plays, best stars, completed level
  count, XP per game), `weeklyActivity(progress, now)` (last-7-day session/XP buckets with stable
  day labels and a peak for bar scaling), `recommendationsFor` (up to three deterministic, deduped
  suggestions — the first never-played game, the least-practiced skill, the next uncompleted level
  per game — returning an empty satisfied state once every game is played, every skill practiced,
  and every level completed), and `worldProgressFor` (per-world placed/total counts via the Stage 08
  `buildWorldState` plus pack-wide collected vs total rewards).
- **ParentDashboard component** (`src/components/ParentDashboard.tsx`): a per-child card with avatar
  badge, nickname, age band, totals, activity (recent sessions), skills practiced, games, a seven-day
  trend bar chart, recommendations, and world progress. Props-injected and presentational; explicit
  "no child profiles", "no activity yet", and "staying strong" (satisfied) states; the trend window
  anchors to a stable `APP_START_MS` so rendering stays deterministic with no live clock.
- **Wiring** (`app/parent.tsx`): the dashboard renders inside the existing parent gate, above the
  child list, and is fed `useChildProfiles`/`useProgressionStore`/`useContentPack` — it never writes
  progression, preferences, profiles, or Firestore, and sign-out stays untouched.
- **Tests**: dashboard domain (buckets under injected `now`, rec cap/dedupe/satisfied state, world
  counts, skills accuracy), component (per-child summary, all empty states), and a `parent-route`
  app test that renders the dashboard behind the gate from the live store with no mutation —
  `npm test` now runs 236 tests across 41 suites, all green.

## Stage 12: offline & sync (SQLite-first)

- **SQLite is the durable local database** (`src/db/`): `expo-sqlite` (promise API) behind a small
  `SqlDatabase` seam; one migration (`SCHEMA_VERSION = 1`, PRAGMA `user_version`) creates parent-scoped
  `children` / `progression` / `sessions` (PKs include `parent_uid`, so the fixed slot ids are unique
  per parent) plus `content_meta`, `sync_meta`, and the outbox. AsyncStorage is no longer the domain
  database (preferences stay there). Integration tests drive the exact query surface through an
  in-memory SQL engine (`src/db/__tests__/inMemoryDb.ts`).
- **Repository facade** (`src/db/repositories/`): children, progression (revisioned JSON blob),
  sessions (deterministic-id upsert), content meta, and sync outbox (coalescing enqueue per
  kind+entity, pending/done, attempts, drop, `sync_meta`). UI and sync never emit SQL.
- **Cloud gateway + coordinator** (`src/sync/`): `CloudWriteGateway` (RNFirebase `collection`/`doc`/
  `getDocs`/`setDoc`/`deleteDoc`) writes stable doc ids (`parents/{uid}/children/{childId}`,
  `.../meta/progression`, `parents/{uid}/sessions/{sessionId}`) for idempotent retries. The
  `SyncCoordinator` drains the outbox single-flight, yields between drains, re-runs once when a
  request races, drops ceiling-exhausted ops (`MAX_OUTBOX_ATTEMPTS = 5`) and server-refused
  `child.upsert`s (cloud is authoritative for slots, recording `sync_meta.lastConflict`), and derives
  offline/status from real outcomes. Ops are deterministic: idempotent retry for progression/session,
  drop for refused slots, no per-question/tap cloud calls.
- **Transient progression store** (`src/state/progressionStore.ts`): no more AsyncStorage persistence;
  bootstrap hydrates it from SQLite, and `recordOutcome`/`recordResult` update the UI instantly then
  persist (progression + session upsert, outbox enqueue, `requestAppSync`) without awaiting anything.
- **Local-first parent hooks** (`src/parents/hooks.ts`): reads come from SQLite (with a background
  pull on sign-in), creates/deletes mutate SQLite, enqueue `child.upsert`/`child.delete`, and request
  a non-blocking sync — same `CreateChildResult`/`DeleteChildResult` contracts, so the route is
  unchanged. The old `FirestoreParentProvider` is deleted; its cloud duties live in `cloudGateway.ts`.
- **Bootstrap + indicator**: `useLocalFirstBootstrap` (root layout) opens/migrates SQLite, hydrates
  progression, and pulls children only when signed in (signed-out startup still makes zero network
  calls). The offline banner is now sync-result-driven; Retry invalidates the profile query and starts
  a sync.
- **SDK/config**: the non-native `firebase` JS SDK was removed (RNFirebase only); `expo-sqlite` config
  plugin added. Upload of `google-services.json` stays a CI/manual post-prebuild step, so prebuild
  flows are unchanged.
- **Tests**: local data layer, sync coordinator/conflicts, store, and hooks suites — `npm test` now
  runs 256 tests across 44 suites, all green.

## Stage 15: adaptive learning (deterministic difficulty)

- **Decision engine** (`src/adaptive/`): a pure, deterministic `recommendLevel(pack, state, gameId)`
  picks the level a session starts at from the active child's local progression — `first` on a fresh
  start, the lowest unlocked not-yet-mastered level (`next` if unplayed, `practice` if replayed),
  a review of the most recent level when its best accuracy is below the review floor, and the top
  unlocked level (`practice`) once everything is mastered. It never recommends a locked level and
  never skips content; no randomness, no network, no state added.
- **Mastery model** (`src/adaptive/rules.ts`): named thresholds `MASTERY_PLAYS` (3), `MASTERY_ACCURACY`
  (0.9, the 3-star band), `REVIEW_ACCURACY` (0.5); `levelMastery` reports plays/bestAccuracy/mastered
  so the rule is auditable and unit-tested.
- **Explainable copy** (`src/adaptive/explain.ts`): each recommendation carries a stable machine
  reason (`first`/`next`/`practice`/`review`) mapped to one neutral line ("Start at level 1.",
  "Warm up on level 2."); the Play tab renders it on every game card
  (`recommendation-note`).
- **Route wiring** (`app/play/[gameId].tsx`): sessions now start at the recommended level (falling
  back to the first level), subscribing to the active child's progression the same way the Play tab
  does.
- **Stability fix** (`src/state/progressionStore.ts`): `selectChildProgress` returns a stable cached
  empty progression so `useShallow`/`useSyncExternalStore` never sees a fresh object identity per
  render (matches the `useSyncExternalStore` snapshot-caching contract).
- **Tests**: adaptive suites (rules/recommend/explain) covering the full decision matrix, the Play-tab
  note test, and the existing route suites — `npm test` now runs 368 tests across 65 suites, all
  green.

## Stage 16: parental monetization (premium gating, inert by default)

- **Content model** (`src/data/model/content.ts`): optional `premium?: boolean` on games and
  characters; `validate.ts` accepts the flag when boolean and rejects non-boolean values (schema
  stays v1 — no migration).
- **Billing seam** (`src/billing/`): a `BillingProvider` interface (`loadEntitlements`,
  `getCatalog`, `purchase`, `restore`) with a default `DisabledBillingProvider` — `available: false`,
  empty catalog, `unavailable` results, zero network/SDK. `createBillingProvider()` stays a disabled
  no-op even when `EXPO_PUBLIC_BILLING_ENABLED=true`; real Play Billing is deferred to a credentialed
  release. `.env.example` documents the flag.
- **Entitlement store** (`src/billing/store.ts` + `entitlements.ts`): parent-level `owned` set seeded
  from `loadEntitlements` at mount (one-shot, guarded), `resolveAccess(itemId, owned)` →
  `owned`/`locked` as a pure function, restore/purchase actions. Nothing is ever stored per child
  profile.
- **Parent shop** (`src/components/parent-shop.tsx`, mounted in `app/parent.tsx` behind the parent
  gate): premium catalog with per-item owned/locked state, "Purchases aren't available in this build
  yet." when disabled, "Restore purchases" only when available, and a confirm-to-buy step for every
  purchase. The only purchase surfaces in the app live here.
- **Child-facing gating**: `app/play/[gameId].tsx` shows a `premium-lock` screen for unowned premium
  games and does not start a session while locked (it resumes once ownership hydrates);
  `app/(tabs)/play.tsx` badges unowned premium cards "For parents" (`premium-badge`).
- **Tests**: billing suites (catalog/entitlements/provider/store), parent-shop component suite
  (unavailable, empty, owned, locked, confirm flow, restore availability), play-route lock test,
  play-tab badge test, and validation cases for the premium flag — `npm test` now runs 398 tests
  across 70 suites, all green.

## Stage 17: notifications (parent reminders, inert by default)

- **Notification service seam** (`src/notifications/service.ts`): a `NotificationService` interface
  (`requestPermission`, `schedule`, `cancelAll`) with a default `NoopNotificationService` —
  `available: false`, everything resolves to `unavailable`, zero native module, zero network.
  `createNotificationService()` stays inert even when `EXPO_PUBLIC_NOTIFICATIONS_ENABLED=true`;
  real local scheduling / FCM push is deferred to a credentialed native release.
  `.env.example` documents the flag. Tests inject a fake service via
  `setNotificationServiceForTesting()`.
- **Parent-level, persistent, opt-in preferences** (`src/notifications/store.ts` +
  `preferences.ts`): a zustand store persisted to AsyncStorage (`wondersprout/notifications/v1`),
  parent-scoped — never per child. Defaults are off (Sunday 18:00). Validation rejects non-boolean
  `enabled`, out-of-range days, and malformed `HH:mm`; read-time normalization folds corrupt
  persisted values back to defaults.
- **Conservative policy engine** (`src/notifications/policy.ts`): pure `nextScheduleAt(prefs, now)`
  returns the next strict future occurrence of the weekly day/time (rolling over the week boundary,
  at most one scheduled summary per week) or `null` when disabled/malformed;
  `summaryNotification(prefs, counts)` builds stable, neutral copy ("Weekly progress summary");
  `routeForKind('weekly-parent-summary')` → `/parent`.
- **Parent reminders card** (`src/components/parent-reminders.tsx`, mounted in `app/parent.tsx`
  behind the parent gate): shows "Notifications aren't available in this build yet." in QA; with an
  available service it renders the opt-in toggle and day/time controls that persist to the store.
  No child-facing surface references notifications.
- **Tests**: preferences (defaults, validation rejects, corrupt-fold), policy (cadence matrix incl.
  week rollover and disabled, stable copy, deep-link route), service (noop inert, create + testing
  seams), store (toggle persistence, rehydration normalization), parent-reminders component
  (unavailable note, available controls, persistence) — `npm test` now runs 423 tests across 75
  suites, all green.

## Stage 18: analytics, privacy & safety (inert by default)

- **Privacy-first analytics seam** (`src/analytics/`): an `AnalyticsService` interface (`setEnabled`,
  `logEvent`) with a default `NoopAnalyticsService` — `available: false`, zero SDK, zero network.
  `createAnalyticsService()` stays a no-op even when `EXPO_PUBLIC_ANALYTICS_ENABLED=true`
  (documented in `.env.example`); real native analytics is deferred to a credentialed release.
  `trackEvent(name, params)` logs **only** when three gates hold (build flag + available service +
  the parent's persisted opt-in), and the event/param allowlist (`src/analytics/events.ts`) makes
  child PII inexpressible: only `env`/`result`/`count`/`version` params survive `sanitizeEvent`,
  and unknown event names are dropped. Tests inject a fake service via
  `setAnalyticsServiceForTesting()`.
- **Parent privacy center** (`src/privacy/` + `src/components/privacy-center.tsx`, mounted in
  `app/parent.tsx` behind the parent gate): a store persisted to AsyncStorage
  (`wondersprout/privacy/v1`) holds `analyticsOptIn` (default off, parent-scoped, merge-normalized on
  read); the card shows where data lives, a persisting analytics toggle, and a confirm-then-erase
  "Erase local data" flow. The default `AppDataEraser` clears AsyncStorage and, when available,
  `expo-sqlite`'s `deleteDatabaseAsync`; the injectable `EraseService` seam reports
  `erased | unavailable | failed` honestly after explicit confirmation (`setEraserForTesting()`).
- **Inert App Check seam** (`src/safety/appCheck.ts`): an `AppCheckProvider` interface (`available`,
  `getToken`) with a `NoopAppCheck` that reports `available: false` and resolves `getToken` to
  `unavailable`; `createAppCheckProvider()` stays inert even when `EXPO_PUBLIC_APP_CHECK_ENABLED=true`
  (documented in `.env.example`). Real Play Integrity validation is deferred to the credentialed
  release; inject via `setAppCheckProviderForTesting()`.
- **Child-safe content review** (`src/safety/contentSafety.ts`): pure
  `reviewContentForChildSafety(pack)` scans every child-facing string (skill/world/game/character/
  item/reward names, question prompts and options) for a fixed banned-term list, external URLs, and
  monetization/promo words, returning deterministic ordered findings with `ok`; the parent-area
  `ContentSafetySummary` card surfaces "Passed" or the matching field paths.
- **Least-privilege Firestore rules source** (`firestore.rules`): only authenticated `parents/{uid}`
  paths (`request.auth.uid == uid`) are allowed; every other path is denied. Deployment and
  end-to-end rule tests join the release stage.
- **Tests**: analytics (allowlist + PII sanitization, three-gate tracking, noop inert), privacy
  (store defaults + rehydration, erase cancellation + result paths), safety (App Check inert seam,
  content review — clean pass, banned terms, URLs, promo words, near-miss benign words),
  components (privacy-center toggle + confirm-erase flows; content-safety passed/findings states) —
  `npm test` now runs 463 tests across 84 suites, all green.

## Stage 19: performance & security (mechanically enforced)

- **Measurable performance budgets** (`src/performance/budgets.ts`): typed invariants — interaction
  response < 5s, frame cadence ≈ 16.7ms (60fps), cold start < 5s low-end reference, ≤ 100 Firestore
  ops per sync run — with a pure `evaluatePerformanceBudgets(metrics)` that returns deterministic
  violations. This table is the acceptance contract for the low/mid-range Android profiling pass
  (a device run: `npx expo run:android` on a low-end handset, comparing in-app cold-start/first-idle
  marks plus device-side FPS/memory traces against these budgets — a release-stage activity the
  table governs).
- **Inert metrics seam** (`src/performance/metrics.ts`): `markStartup`, `recordFrame`,
  `markInteractionsIdle`, and `getPerformanceMetrics` are in-memory-only and no-ops unless
  `EXPO_PUBLIC_PERF_METRICS_ENABLED=true` (documented in `.env.example`, default false); the clock
  and engine are injectable. `app/_layout.tsx` calls `markStartup()` at mount and defers the
  first-idle mark — zero cost and zero effect while disabled.
- **Idle deferral** (`src/performance/defer.ts`): `deferUntilIdle(task, { timeoutMs })` runs
  non-essential work on `InteractionManager.runAfterInteractions` with a timeout fallback and at most
  one pending task; used to record the first-idle metric so it never blocks interactions.
- **Deterministic retry backoff** (`src/sync/backoff.ts` + `coordinator.ts`): pure
  `backoffDelay(attempt, { baseMs, capMs })` — exponential, capped at 8s (defaults), jitter-free — is
  applied by the SyncCoordinator as a retry gate (a drained-but-failed op is not attempted again until
  its backoff window passes). Bounds Firebase request amplification under flaky connectivity at zero
  cost; success-path behavior is unchanged and the ceiling policy still drops after
  `MAX_OUTBOX_ATTEMPTS`.
- **Automated secret audit** (`scripts/security-audit.mjs` + `npm run security:check`): fails CI when
  the tracked (and untracked-but-not-ignored) tree contains private-key blocks, service-account JSON,
  keystores, EAS/Expo/Apple tokens, GitHub/Slack/AWS tokens, or populated Firebase/Google placeholders.
  GitHub Actions `${{ secrets.X }}` references and `.env.example` are allowed. Verified: a sentinel
  secret file is flagged with its path; a clean tree exits 0.
- **Tests**: budgets (clean pass, every violation named), metrics (inert default, env key, fake-clock
  recordings, capped windows, once-only marks), defer (runs on idle, timeout fallback, single-flight),
  backoff (monotone, capped, deterministic, degenerate), coordinator (retry spacing via a retrograde
  clock, existing ceiling/conflict behavior preserved) — `npm test` now runs 484 tests across 88
  suites, all green.

## Stage 20: polish & accessibility (announced, not just animated)

- **Screen-reader announcements** (`src/a11y/announce.ts`): `announce(message, kind)` routes to an
  injectable announcer (default `AccessibilityInfo.announceForAccessibility`,
  `setAnnouncerForTesting` for tests). `GameScreen` announces correct ("Nice one. Well done.") and
  incorrect ("Not quite. Keep going.") answers on the same `questionId`-keyed transitions the motion
  layer uses, and announces earned rewards at completion; pure `feedbackAnnouncement` /
  `rewardAnnouncement` copy builders are unit-tested. Announcements only fire on genuine feedback, so
  reduce-motion and assistive tech never conflict.
- **Inert haptics seam** (`src/haptics/service.ts`): `HapticsService` (notification/impact/selection)
  with a `NoopHapticsService` active unless `EXPO_PUBLIC_HAPTICS_ENABLED=true` (documented, default
  false; `expo-haptics` is deliberately NOT added — the native module joins the credentialed release
  and the enabled branch documents the swap point). Correct answers request a success notification,
  incorrect an error, completion a success; every call resolves safely while inert.
- **Responsive breakpoints** (`src/theme/responsive.ts`): pure `breakpointFor(width)` (compact <400,
  tablet <768, wide ≥768), `responsiveValue(breakpoint, { default, at })`, and the
  `useBreakpoints()` hook. The design-system `Screen` widens horizontal padding from `spacing.lg` to
  `spacing.xl` on tablet/wide breakpoints while keeping content capped and centered.
- **A11y label enrichment**: explicit `accessibilityLabel`s added to the game open-answer input, the
  parent "Nickname" input, and the `OfflineBanner` Retry button; the open-answer input is verified
  queryable by label in tests.
- **Tests**: announce seam routing + copy, haptics inert-default + injected routing, breakpoint
  math + value fallback, GameScreen integration (feedback/reward announce calls and haptic request
  per kind; silent when nothing earned) — `npm test` now runs 505 tests across 91 suites, all green.

## Stage 21: production release (audited, gate-hardened)

The QA-APK and PROD-EAS workflows were scaffolded in project-bootstrap; Stage 21 audits them against
the roadmap and closes the gaps addressable without a live GitHub/EAS/Play run:

- **Secret audit gates every pipeline**: `npm run security:check` (Stage 19) now runs in `ci.yml`
  (every `qa` push/PR) and in both release workflows before env validation/build, so a committed
  keystore, service-account JSON, or EAS token fails the pipeline that would build from it.
  `format:check` also runs in the PROD job for parity with QA/CI.
- **Verified release invariants (see `openspec/changes/release-production-v1/acceptance-evidence.md`)**:
  `release-qa-apk.yml` is `workflow_dispatch`-only with a `qa` branch gate, fail-closed
  `validate:env -- qa`, pre-build gates, signed `assembleRelease`, APK artifact upload, and no
  automatic Play submission. `release-prod-aab.yml` is `workflow_dispatch`-only with a `prod`
  branch gate, fail-closed `validate:env -- prod`, `eas build --profile production`, and the EAS
  build id reported to the run summary via `scripts/report-eas-build.mjs`. Environment isolation is
  fail-closed (anything not explicitly `prod` resolves to `qa`).
- **Promotion stays manual and recorded**: QA install/verify → PO approval → manual `qa → prod`
  merge → manual PROD dispatch → human review before Play submission. No workflow step merges or
  publishes.
- **Deferred post-merge activities** (cannot run here — no GitHub Actions/EAS/Play access): the
  first real APK/AAB build, on-device/emulator install validation, EAS build monitoring, and Play
  Console track setup/submission/rollback. These are runbook steps beginning at
  "Release runbooks".

## Stage 14: content management (aggregate remote content)

- **Content domain tooling** (`src/content/`): `versions.ts` (semver `parse`/`compare`/`bump`),
  `hash.ts` (`stableStringify` + FNV-1a `contentChecksum` → `sha-fnv1a:<hex>`), and `publish.ts`
  (`ContentDocument { pack, checksum, publishedAt }`, `buildContentDocument`,
  `validateContentDocument`). App code imports via `@/content`; the Node CLI imports the same
  modules by relative path.
- **Content store** (`src/content/store.ts`): zustand store seeded from the bundled pack;
  `installRemotePack` atomically swaps the served pack to a newer remote one; `useContentStatus`
  exposes `bundledVersion`/`installedVersion`/`lastCheckedAt`/`source` (`bundled`|`remote`).
- **Update refresh** (`src/content/gateway.ts` + `refresh.ts` + `service.ts`): one aggregate Firestore
  read per signed-in launch (`content/pack-<channel>`, channel = bundled locale `en`);
  `createContentRefresher` installs only a strictly-newer, structurally-valid, checksum-consistent
  document, caches it in SQLite, invalidates the `['content-pack']` query, and feeds the in-app
  connectivity indicator. Signed-out startup stays zero-network; `bootstrapContent` hydrates the
  store from the SQLite cache on every boot (valid + newer than bundled only).
- **SQLite cache**: `SCHEMA_VERSION` bumped to 2 with a `content_packs` table (channel PK, version,
  checksum, payload JSON, publishedAt, installedAt) served through `contentPackRepository`
  (`get`/`put` upsert).
- **UI** (`src/components/content-status.tsx`): read-only `content-status` row in the parent area —
  "Bundled content v0.5.0" or "Content updated to vX.Y.Z" — mounted at the foot of `app/parent.tsx`.
- **Publish tooling** (`scripts/content/publish.ts` via `npm run content:publish`): `--pack <json>`,
  `--bump patch|minor|major`, `--out <path>`, `--json` builds and validates the aggregate document
  from a content pack and prints its version/checksum; exit 0 on success, 1 on any failure. Dev-only
  `tsx` + `@types/node`. Example:
  `npm run content:publish -- --pack src/data/bundled/content-pack.json --bump patch --out dist/content/pack-en.json`
- **Firestore rules** (documented, not deployed): the `content` collection is world-readable so
  signed-in devices can pull updates, and write is restricted to admin-claims so only the publish
  tool (or a trusted admin console session) can write aggregate documents:

  ```firestore.rules
  service cloud.firestore {
    match /databases/{database}/documents {
      match /content/{document} {
        allow read: if request.auth != null;
        allow write: if request.auth != null && request.auth.token.admin == true;
      }
    }
  }
  ```

  > **Note (Stage 18 supersession):** the committed `firestore.rules` (source of truth, Stage 18) is
  > strict least-privilege — only `parents/{uid}` trees are readable/writable and **every other
  > path, including `content/`, is denied.** Until a world-readable `content` read rule is merged
  > back in, remote content refresh (`content/pack-en`) will be rejected by Firestore and the app
  > silently keeps the bundled pack. Reconcile before the first live release.

- **Tests**: content suites (versions/hash/publish/store/gateway/refresh/service), extended db
  repositories/migrations suites, store-backed `useContentPack` hook tests and the `ContentStatus`
  component suite — `npm test` now runs 345 tests across 61 suites, all green.

## Stage 13: animation, celebration & character visuals

- **Motion tokens** (`src/theme/motion.ts`): `ease` presets (`standard`/`emphasize`/`soft`),
  `reveal`, `celebrate`, `burst`, and `feedback.correct/incorrect` timing shapes on top of the existing
  `press`/`transition`.
- **Reduce Motion support** (`src/motion/reduce-motion.tsx`): `ReduceMotionProvider` (mounted in
  `app/_layout.tsx`) reads `AccessibilityInfo.isReduceMotionEnabled` at boot and on change; every
  primitive renders a plain static `View` when it is on. `ReduceMotionContext` allows tests to force
  the setting.
- **Reusable primitives** (`src/motion/primitives.tsx`): `Reveal` (entrance), `Pop`, `Pulse`, `Shake`
  — driven by `active` + `retriggerId`, tokenized `withTiming`/`withSpring`, and never bespoke to a
  screen.
- **Session-completion celebration** (`src/motion/celebrate.ts` + `src/celebration/`):
  `buildCelebrationPlan` derives stars/score/accuracy/reward names from the completed session;
  `CelebrationOverlay` shows once per completion (tracked via `celebratedSessionId` in `GameScreen`),
  with a Reanimated-view `ConfettiBurst` and a decorative Skia `SkiaSparkle`. Reduce Motion swaps the
  burst for the static summary. No celebration without rewards.
- **Answer feedback** (`src/state/playSessionStore.ts` + `GameScreen`): `lastResult` (`{correct,
questionId}`) is set on submit and cleared on start/done; a `FeedbackBanner` pulses on correct
  ("Nice one!") or shakes on incorrect ("Not quite — keep going!") between questions, never replays per
  question.
- **Character visuals** (`src/character/`): `resolveCharacterAsset`/`riveAssets` (static Metro-safe
  `require` registry), `clampCharacterState` (`idle`/`celebrate`), and a never-throwing
  `CharacterSprite` (error-boundary + `onError` fallback) that renders the Rive viewer when an asset
  resolves and otherwise shows the emblem `AvatarBadge`. `content-pack.json` now bundles six sprout
  characters (flower, ladybug, sun, caterpillar, leaf, raindrop) with emblems and `assetId: null`;
  `characterForAvatar` + `ChildProfileCard` map the child's avatar to a sprite (badge fallback
  otherwise).
- **World unlock pop** (`src/components/WorldMap.tsx`): a per-mount snapshot of unlocked tile ids makes
  newly unlocked items pop once via `Pop`, with no store changes and no pop for tiles unlocked before
  the view session.
- **SDK**: Rive/Skia/Reanimated deps added earlier; `expo`, `expo-auth-session`, `expo-linking`, and
  `expo-router` patch-aligned via `npx expo install` (`expo-doctor` 21/21). Rive is only reachable
  through the static registry — zero `.riv` files ship until an owning stage adds them.
- **Tests**: motion/celebration/character suites plus updated GameScreen, ChildProfileCard, WorldMap,
  and playSessionStore tests — `npm test` now runs 300 tests across 52 suites, all green.

## Stage 09: progression & rewards

- **Progression domain** in `src/progression/`: typed `ProgressionState` (per-game/level bests and
  plays, total XP/stars, collected reward ids, earned achievement keys, per-skill practice counts)
  with pure deterministic rules — `starsForAccuracy` (≥0.9 → 3 stars, ≥0.5 → 2, else 1),
  `xpForOutcome` (`score + correct*5 + rewardedIds.length*15`), a pure reducer
  (`applySessionOutcome`) that records a completed session without mutating bests, and deterministic
  unlock/achievement derivation (`levelIsUnlocked` unlocks a level only when the previous one is
  completed; `achievementsEarned` maps the four fixed keys `first-play`, `first-reward`,
  `star-perfect`, `explorer` — unknown keys never satisfy).
- **Persisted store** (`src/state/progressionStore.ts`): Zustand `persist` on AsyncStorage
  (key `wondersprout/progression/v1`), persisting only progression state, with a merge guard that
  defaults unknown/older payloads to a fresh progression and an `isHydrated` flag so the UI can show
  loading until progress loads. Progression survives app restarts — no Firebase, no network.
- **Completion wiring + world**: the play route records each session result through
  `recordResult`, and the World tab now reads `collectedRewardIds` from the persisted store instead
  of the Stage 08 in-memory `worldStore`, which was removed.
- **First four achievements** authored in `content-pack.json` (`0.4.0`, `wondersprout-seed-v4`):
  Bright Start (first game), Treasure Finder (first reward), Star Perfectionist (perfect 3-star
  game), and Explorer (play every game) — recomputed whenever a session is recorded.
- **Progress tab**: loading until hydration completes, total XP/stars, per-game best stars +
  play counts + unlocked levels, achievements earned vs locked, per-skill practice, and an empty
  message before the first play; the Play tab shows each game's unlocked-levels count so unlock
  rules are observable.

## Stage 3 (Sproutoria): world locations and chapters in the content model

- **Optional collections, not a new schema version.** `LocationDefinition` and `ChapterDefinition` are
  added to `ContentPack` as `locations?` and `chapters?`. `meta.schemaVersion` stays `1`; the pack
  `version` records the shape, so the bundled pack moved `0.4.0` → `0.5.0`. Every existing 101 question
  and all 60 levels are byte-identical between the two revisions — only the two new collections and
  the version string changed. A pack without the collections still validates.
- **Locations are bound to skills, never to game names.** A `LocationDefinition` carries a `skillId`;
  `locationForGame` resolves through the game's _primary_ skill, and `skillKeyOf` reads the canonical
  key out of `pack.skills` rather than pattern-matching an id. The five canonical places are
  numeracy → Number Village, reading → Story Forest, science → Discovery Lab, logic → Puzzle Peaks,
  creativity → Creation Garden. Pattern Builder declares `logic` then `creativity` and so resolves to
  Puzzle Peaks; reversing the `locations` array does not change the answer.
- **Pure derivations** live in `src/data/model/locations.ts` — `locationForGame`, `locationForSkill`,
  `locationForSkillKey`, `gamesForLocation`, `chaptersForGame`, `chapterForLevel`. Nothing is cached or
  stored: the world is recomputable from the pack plus progression. Ordering is always total
  (authored `order` first, id as the tie-break), so a pack that omits `order` still renders stably.
- **Chapters prefer authored ranges, then fall back to size-based grouping.** `chaptersForGame` returns
  authored chapters when a game declares them and otherwise groups levels in tens. A game with no
  levels returns no chapters even if it authored them — empty chapter lists would advertise progress
  the child can never make. A 100-level game yields ten chapters and a partial trailing chapter is
  marked as the finale.
- **The validator rejects rather than ignores.** Declared-but-malformed `locations`/`chapters` fail
  loudly so a bad authoring pass cannot make the world's places quietly disappear. Two locations may
  not claim one skill; two chapters in a game may not share an `order`, overlap an order range, or
  both be the finale; a range must contain at least one real level; and authored chapters must cover
  every level of the game, because a level the authored ranges miss would be invisible in the
  adventure path — finished, with nothing to advance to.
- **Authoring keeps that invariant.** `npm run content:levels -- --up-to <n>` appends levels past a
  game's last authored chapter and closes the gap with new size-based chapters, moving any existing
  finale onto the last appended chapter. `--up-to 100` reports 440 levels and 45 chapters added and
  the result validates.
- **Tests** (`src/data/model/__tests__/locations.test.ts`, `validate-locations.test.ts`,
  `extendLevels.test.ts`): mapping is order-independent, an unmapped skill has no location, chapter
  listing and membership are exact, the 100-level path stays bounded, and pre-existing packs without
  the collections still validate. Two suites that hard-coded `0.4.0`
  (`src/content/__tests__/refresh.test.ts`, `service.test.ts`) now derive their versions relative to
  the bundled pack, so the next content bump will not silently invalidate them.

## Stage 4 (Sproutoria): world state and the level lifecycle

- **`LevelAccess` is total over the session lifecycle.** `src/progression/levelGate.ts` now reports one
  of `free`, `in-progress`, `mastered`, `unlocked`, `gated`, or `locked`, and a screen can render a
  level's whole situation from that value alone — no caption or label is ever string-matched to
  derive a state. `isPlayableAccess`, `levelIsInProgress`, and `inProgressLevelIds` sit alongside it,
  and `levelIsAccessible` keeps free, in-progress, mastered, and unlocked levels playable so a child
  can always return to something they started.
- **A start is persisted, an outcome replaces it.** `ProgressionState.startedLevelIds` survives a
  restart: the world derives its state from persisted progression, so an in-memory-only start would
  make `in-progress` unobservable after a relaunch and silently drop the child back to `free`.
  `recordOutcome` drops the id on completion, and `markStarted` is idempotent — re-opening a level
  queues no second write. Neither appends a session row, because neither means a level was played.
- **World state is a pure derivation, not a store.** `src/world/world.ts` adds `LocationDevelopment`,
  `LocationStage`, and `buildLocationStates`, computing `untouched`/`sprouting`/`growing`/`flourishing`
  from the pack, the child's persisted progression, and a location id. There is no in-memory world
  store and deriving state writes nothing. ME and WORLD read reward totals through the single shared
  `worldResources()` selector, so the two surfaces cannot disagree.
- **A place grows from every skill practised there, not just its primary one.** A game has exactly one
  home (`locationForGame`, through its primary skill), but a place counts every game that develops its
  skill — so Pattern Builder grows both Puzzle Peaks and Creation Garden. Place totals therefore
  overlap and legitimately exceed the 60 bundled levels (12 / 12 / 12 / 24 / 12).
- **Reward levels open through one provider-neutral action.** The parent's `RewardLevelsSection` in
  `app/parent.tsx` writes `rewardedUnlocks` through `recordUnlock`, which is durable and idempotent
  and, like a start, appends no session row. It lists only the levels a child is actually waiting on —
  `gated` levels plus ones already unlocked — rather than every level past the free limit, which would
  be 50 rows on the bundled pack. No ad provider exists, so this is not rewarded-ad behaviour and
  production ads stay disabled. Pressing a gated node on WORLD no longer navigates to a different
  level; it renders `world-gate-notice` saying a parent unlocks it, because silently substituting
  another level would look like the gate was ignored.
- **Explicit states on both surfaces.** WORLD and ME render the shared `LoadingState`, `EmptyState`,
  and `ErrorState`, and the shared views take an optional `testID` defaulting to `loading-state`,
  `empty-state`, and `error-state` so a test can assert the state rather than the prose.
- **Tests**: eight lifecycle cases in `src/progression/__tests__/levelGate.test.ts`, reward-gate rules
  in `unlocks.test.ts`, store durability in `src/state/__tests__/progressionStore.test.ts` (including a
  cold-restart assertion that an interrupted level still reports `in-progress`), per-game /
  loading / empty / error / gate coverage in `src/app-tests/__tests__/world-tab.test.tsx`, the parent
  unlock action in `parent-route.test.tsx`, and ME error/empty coverage in
  `src/components/__tests__/MeTab.test.tsx`.

## Stage 08: world building

- **A seeded child world** in `src/data/bundled/content-pack.json` (`0.2.0`,
  `wondersprout-seed-v2`): WonderSprout Grove with three zones (meadow, garden, pond), ten placeable
  items, and five of them locked behind rewards — earning the Counting Buddy, Pattern Maker, Garden
  Keeper, Word Wizard, or Little Scientist badge visibly places that item in the child's world.
- **Additive world model**: `WorldItemDefinition` now optionally carries `zone`, `emblem`, and
  `unlockRewardId`; the validator checks item→reward references (and non-empty zone/emblem), so
  every existing pack stays valid.
- **Pure world logic** in `src/world/` (`zonesForWorld`, `itemsByZone`, `buildWorldState`,
  `rewardsUsedByWorld`) derives per-zone tiles with locked/unlocked state and placed/total counts
  from the pack plus a set of collected reward ids — no React or persistence.
- **In-memory world store** (`src/state/worldStore.ts`): completing a play session records its
  resolved rewards, and the World tab reads them back as placements. Nothing is persisted — a
  restart resets the world (persistence is a later stage, linking to the child profile).
- **WorldMap component** (`src/components/WorldMap.tsx`): world name, "M of N placed", one card per
  zone with tile badges — locked items render as muted placeholders, earned items render with the
  item's emblem/initial in its deterministic accent color. The World tab keeps its loading,
  empty, error+retry behavior and still lists the game cards to play from.
- **Question fix**: `QuestionOptions` is keyed by question id so selection never leaks from one
  question to the next in a multi-question session.

> **Branches and releases**: nothing in this project is automatic. People review, verify, and
> approve every step (see [Branching & approval flow](#branching--approval-flow)).

## Stage 07: first games

- **Five playable seed games** in `src/data/bundled/content-pack.json` (`0.1.0`,
  `wondersprout-seed-v1`), one per game kind, each mapped to its roadmap skill: Monster Count
  (numeracy), Pattern Builder (logic + creativity), Memory Garden (logic), Word Adventure (reading),
  and Science Lab (science) — two levels each, 3–5 questions per level, and rewards spanning
  collectible, badge, and currency kinds.
- **Question kinds cover the whole rules surface**: pick-one (single choice), pick-many (select all
  living/flying items), sequence (order a pattern), match (link pairs like `rose=red`), and open
  (typed answers, manually flagged). Every game plays start→complete through the Stage 06 engine —
  no per-game screens.
- **Non-giveaway options**: a new pure `displayOptions` helper (`src/game/display.ts`) renders each
  question's options in a deterministic, seed-stable order (questions with ≥3 options reshuffle
  across plays) so the correct answer (`options[0]` in the content model) is never pinned to the
  first slot — rule evaluation is untouched.
- **Validation + play-through tests**: the bundled pack passes `validateContentPack`; a seed-games
  suite plays every game fully-correct (complete, full score, 100% accuracy, declared rewards
  resolved) and with one intentional miss (score/accuracy drop, session still completes).
- World-building/game-selection UI, progression persistence, and richer content are later stages.

> **Branches and releases**: nothing in this project is automatic. People review, verify, and
> approve every step (see [Branching & approval flow](#branching--approval-flow)).

## Stage 06: game engine

- **Pure engine core** in `src/game/` (no React/Firestore/network): question rules
  (`rules.ts` — pick-one, pick-many, sequence, match, open), session lifecycle
  (`session.ts` — start/answer/advance/complete as pure reductions over a `PlaySession`),
  scoring (`scoring.ts` — per-question points, half credit for overtime, accuracy),
  timing (`timing.ts` — elapsed/remaining/overtime, non-total so kids can still answer),
  and reward resolution (`rewards.ts` — collectible/badge/currency per level, surfaced with the
  result, never persisted).
- **One generic screen + one route**: `app/play/[gameId].tsx` + `src/components/GameScreen.tsx`
  render any game from its `GameDefinition`/levels/questions via `@/data` — no per-game-kind
  screens, satisfying "a generic game definition renders without a dedicated screen." Play and
  World tabs link to it when a game exists and keep their earlier strings while content is empty.
- **Validation stays the gate**: the route only starts sessions for ids present in the validated
  content pack, with loading/empty/error/retry states identical to the rest of the shell.
- **Session state** lives in a non-persisted Zustand slice (`src/state/playSessionStore.ts`);
  progression/reward persistence is a later stage.
- Levels may now declare `rewardIds` (optional, additive to the Stage 05 model), validated by
  `validateContentPack`.
- No first-games content, world-building UI, or progression yet — later stages build on this engine.

> **Branches and releases**: nothing in this project is automatic. People review, verify, and
> approve every step (see [Branching & approval flow](#branching--approval-flow)).

## Stage 05: content model

- **Typed data contract** in `src/data/model/`: a single `ContentPack` covering `meta`
  (`schemaVersion`, `version`, `packName`, `locale`), `skills`, `worlds`, `games`, `levels`,
  `questions`, `rewards`, `characters`, `items`, `achievements`, and `assets`, with stable enum
  keys for skills, game kinds, question kinds, reward kinds, and asset kinds.
- **Runtime validation** (`validateContentPack`) enforces the schema — supported schema version,
  globally unique entity ids, and referential integrity (games→skills, levels→games,
  levels→questions, questions→games/levels, items→worlds) — returning typed errors instead of
  crashing, so malformed content can never reach gameplay code.
- **Provider boundary**: `ContentProvider` exposes `schemaVersion` and `validate()`; the bundled
  provider validates its snapshot at construction and serves it synchronously (offline, no
  network — the Stage 01 startup guarantee is preserved).
- **Bundled pack**: `content-pack.json` carries the five foundation skills as seed content with
  `schemaVersion: 1`; deeper worlds/games/content ship in later stages through this same shape.
- No game-engine, world-building, or progression logic here — later stages consume the contract.

> **Branches and releases**: nothing in this project is automatic. People review, verify, and
> approve every step (see [Branching & approval flow](#branching--approval-flow)).

## Stage 04: design system

- **Design tokens** in `src/theme/`: a dark blue/purple atmosphere palette (`night #17113B`,
  `atmosphere #221A52`, `surface #2C2361`) with playful accents (brand green, sky, sun, berry,
  grape, leaf), semantic color roles (`colors.ts`), spacing + responsive `maxWidth` cap
  (`spacing.ts`), `sm→xl` + `pill` radii (`radii.ts`), typography variants
  title/heading/body/caption/label (`typography.ts`), and motion presets (`motion.ts`). Everything
  is typed and exported from one facade (`src/theme/index.ts`); `pickAccent`/`accentColor` give
  deterministic per-seed avatar/card accents.
- **Presentational components** in `src/design-system/`: `Screen` (atmosphere + safe area +
  centered max-width content), `Text` (token variants/colors), `Button` (primary/secondary,
  loading→ActivityIndicator+disabled, disabled state), `Card` (colorful rounded surface with
  optional press), `AvatarBadge` (deterministic accent, emoji avatar), and `PressedScale`
  (Reanimated press feedback reading motion tokens). No game/progression/content logic lives here.
- **Applied to the entire shell**: Home/World/Play/Progress, tab bar, parent area, sign-in,
  state-views, parent gate, and env banner all consume the tokens/components; routes, strings, and
  behavior are unchanged. `app.json` splash/adaptive-icon backgrounds moved to the dark
  atmosphere (`#17113B`) and the status bar renders light.
- **Testing**: `jest.setup.js` mocks `react-native-worklets` + reanimated's `setUpTests()`, so the
  Reanimated-based components are unit-testable. New token-integrity tests include WCAG contrast
  checks; component tests cover render/variants/press/disabled/loading. Existing suites pass with
  a safe-area provider wrapper where screens now use `Screen`.

> **Branches and releases**: nothing in this project is automatic. People review, verify, and
> approve every step (see [Branching & approval flow](#branching--approval-flow)).

## Stage 03: app shell & navigation

- **Child-facing shell**: a bottom tab navigator with **Home**, **World**, **Play**, and **Progress**
  tabs, plus a gated **Parent** route. The Home tab greets the active child (nickname) when one is
  selected, and otherwise prompts the parent to set up/select a child profile.
- **Screens are data-driven placeholders**: World reads the bundled content pack and renders
  loading / empty / error+retry states; Play and Progress render scope-bound empty states. No
  games, content model, progression, design system, or child-session scope (those are later
  stages).
- **Reusable states**: `src/components/state-views.tsx` provides `LoadingState`, `EmptyState`,
  and `ErrorState` (with retry and an offline-aware variant) used by every data-reading surface.
- **Routes**: `/` (Home tab), `/world`, `/play`, `/progress`, `/parent`, `/sign-in`. Successful
  sign-in routes to `/parent` so a parent lands back in the parent area.
- **No startup network**: the tab shell boots with the exact Stage 01/02 guarantee — zero Firebase
  network calls at launch; auth and Firestore stay guarded and lazy.

> **Branches and releases**: nothing in this project is automatic. People review, verify, and
> approve every step (see [Branching & approval flow](#branching--approval-flow)).

## Stage 02: parent auth & child profiles

- **Parent accounts**: sign-up/sign-in with email/password, plus optional Google sign-in. The
  parent session persists on the device (Firebase Auth durable persistence over AsyncStorage).
- **Parent gate**: protected parent areas render a loading indicator during session restore, a
  sign-in prompt when signed out, and the protected content only when signed in.
- **Child profiles**: a signed-in parent owns up to **three** child profiles, each storing only a
  nickname, an avatar id, an age band, and the fixed child slot id (`slot0|slot1|slot2`) that
  future progression data links to. No email/phone/address/location/contacts/public profile.
- **No child accounts**: a child profile never creates a Firebase Auth account.
- Everything auth/firestore is **guarded and lazy**: no network calls at ordinary startup; the
  handles resolve to `null` until a signed-in action reads them.

> **Branches and releases**: nothing in this project is automatic. People review, verify, and
> approve every step (see [Branching & approval flow](#branching--approval-flow)).

## Resolved platform versions (Stage 01)

| Layer             | Version                                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| Expo SDK          | 57 (`expo@~57.0.24`)                                                                           |
| React Native      | 0.86.3                                                                                         |
| React             | 19.2.3                                                                                         |
| TypeScript        | 6.0.3 (strict)                                                                                 |
| Zustand           | 5.0.15                                                                                         |
| TanStack Query    | 5.103.2                                                                                        |
| Skia              | `@shopify/react-native-skia@2.6.2`                                                             |
| Rive              | `@rive-app/react-native@0.4.20`                                                                |
| Reanimated        | 4.5.1 (+ `react-native-worklets@0.10.1`)                                                       |
| expo-dev-client   | `~57.0.19`                                                                                     |
| Firebase (native) | `@react-native-firebase/app\|auth\|firestore` `^26.4.0` (Stage 12 replaced the removed JS SDK) |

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

`.env` carries the single production Firebase manifest. Local development always runs against the
QA build shell (`EXPO_PUBLIC_APP_ENV=qa`) with the production Firebase backend — WonderSprout has
ONE Firebase project (`wondersprout-759a5`); real values are never stored in git.

### Enabling Google sign-in (one-time, console)

1. Firebase console → **Authentication → Sign-in method** → enable **Email/Password** and
   **Google**.
2. Firebase console → **Project settings → Add app → Web** (a Web client is what the
   `expo-auth-session` flow exchanges against) → note the generated **Web client ID**.
3. Set `EXPO_PUBLIC_GOOGLE_CLIENT_ID=<web client id>` in `.env` (and as a CI secret for QA
   release builds on the `qa` branch). Until this is set the Google button renders as
   "unavailable (not configured)" and the app keeps working with email/password only.

### Firestore security rules (deploy)

The repository owns `firestore.rules` + `firebase.json` as the source of truth. To deploy:

```bash
npx firebase deploy --only firestore:rules --project wondersprout-759a5
```

Rules enforce owner-only parent/child access, fixed child slots (`slot0|slot1|slot2`, create-once),
the three-child cap, and a write-time field allow-list. Deployment is a manual console/CLI action —
there is **no automated rules deploy in CI**.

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
| `npm run validate:env -- --env qa`        | Same validator, explicit `--env` form           |
| `npm run content:levels`                  | Extend bundled levels (see below)               |
| `npm run content:generate`                | Author questions with Gemini (see below)        |
| `npm run openspec:validate`               | Validate every OpenSpec change and spec         |
| `npm run security:check`                  | Fail if a secret is committed                   |
| `npm run version:bump -- patch`           | Bump `app.json` version + `android.versionCode` |

## Levels: free 1–10, rewarded 11+

Level access is a single rule in `src/progression/levelGate.ts`, not a per-screen decision:

- Levels **1–10** are free and follow normal progression: play one, unlock the next.
- Levels **11 and beyond** each need _their own_ unlock. One rewarded view opens exactly one level
  and never opens the ones after it.
- A level past the limit still requires its predecessor to be played. A reward alone is not enough.

`FREE_LEVEL_LIMIT = 10` is a named constant. **100 levels is authoring, not a rule change:**

```bash
# any game to level 100
npm run content:levels -- --game game-monster-count --up-to 100 --dry-run
# drop --dry-run to write src/data/bundled/content-pack.json
```

`content:levels` appends levels by deterministically rotating that game's existing question ids, so it
never invents, drops, or duplicates a question. `--dry-run` writes nothing. The bundled pack is
currently 60 levels (12 per game) over 101 questions.

Rewards carry an optional `value` (default `1`), so diamond and gift totals come from content rather
than from a hardcoded number. `src/progression/resources.ts` is the only place World and Progress read
those totals, so the two screens cannot disagree.

## Content authoring with Gemini (Node-only, never in the app)

`content:generate` is a **development-time authoring tool**. It runs in Node via `tsx` and is
deliberately unreachable from the React Native bundle:

- Nothing under `src/` or `app/` imports `src/content/generation`, and no app file references the
  Gemini endpoint or a key. `scripts/__tests__/authoring.test.ts` asserts this on every test run.
- Requests carry **authoring parameters only** (skill, game, age band, difficulty, level, kind, count).
  There is no field for a child's name, profile, progress, or device id, so personal data cannot enter
  a request even by mistake.
- The key is read from the Node environment as `GEMINI_API_KEY`. It is never an `EXPO_PUBLIC_`
  variable, because those are inlined into the shipped bundle and are public.

```bash
# .env: GEMINI_API_KEY=<your key>       (server-side, git-ignored)
npm run content:generate -- --game game-monster-count --level 11 --count 5
npm run content:generate -- --game game-monster-count --level 11 --count 5 --dry-run
```

- Default model is `gemini-2.5-flash-lite`; override with `GEMINI_MODEL`.
- `--count` is capped at 20 and the pack's own game/level/kind/age-band are validated _before_ the key
  is even read, so a typo is reported offline.
- Every generated question is validated: required fields, known kind, known game, level in range, prompt
  and option length bounds, option count per kind, duplicate options, and the correct answer present in
  the options. **One invalid question fails the whole batch** — a partially-valid batch is never
  written, so nothing unvalidated can reach the content publish path.
- Safety blocks, rate limits, invalid keys, empty responses, and network errors are reported as typed
  failures. There is no automatic retry, so a failure is never mistaken for a partial success.

`npm run security:check` fails if a populated `GEMINI_API_KEY` is ever committed.

## Rewards are off by default

Level unlocks go through `src/rewards`, modelled on the existing parent-only billing seam. It is not a
purchase path and a child cannot buy anything through it.

- **Production is disabled unconditionally**, whatever the flag says.
- QA additionally needs the exact opt-in `EXPO_PUBLIC_REWARDED_ADS_ENABLED=true`; without it the app
  has no reward path at all.
- The only implementation shipped is a development mock labelled "test reward (dev only)". A real ad SDK
  belongs behind this seam in a later, credentials-gated release.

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

| Where                  | Environment    | How it is set                                                   |
| ---------------------- | -------------- | --------------------------------------------------------------- |
| Local dev              | QA             | `.env` (copied from `.env.example`), single production Firebase |
| `ci.yml`               | QA (not built) | green-light checks only — no env values needed                  |
| `release-qa-apk.yml`   | QA             | GitHub secrets `FIREBASE_*`, label `qa`                         |
| `release-prod-aab.yml` | PROD           | GitHub secrets `FIREBASE_*` + EAS secrets, label `prod`         |

Environment resolution is fail-safe: any value other than `prod` resolves to `qa`, and
`scripts/validate-env.mjs` exits non-zero on a label mismatch or any missing field. There is a
single Firebase backend (`projectId` must be `wondersprout-759a5` for qa and prod builds alike):
labels separate the build shells, not the Firebase project.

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

| Secret                                                                                                                                          | Location                              | Used by                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------- |
| `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID` | GitHub Actions secrets (repo)         | `release-qa-apk.yml` + `release-prod-aab.yml` env validation and EAS build env     |
| `EXPO_PUBLIC_GOOGLE_CLIENT_ID` (Google Web OAuth client ID)                                                                                     | `.env` + GitHub Actions secret (repo) | Google sign-in flow (enables the button; absent ⇒ Google shown as unconfigured)    |
| `GOOGLE_SERVICES_JSON_BASE64` (base64 of the Android app's production `google-services.json`)                                                   | GitHub Actions secret (repo)          | `release-qa-apk.yml` restores `android/app/google-services.json` after `prebuild`  |
| `QA_KEYSTORE_BASE64` (base64 of the QA release keystore), `QA_KEYSTORE_PASSWORD`, `QA_KEY_ALIAS`, `QA_KEY_PASSWORD`                             | GitHub Actions secrets (repo)         | `release-qa-apk.yml` signing (`scripts/patch-gradle-signing.mjs`)                  |
| `FIREBASE_*` under `EXPO_PUBLIC_FIREBASE_*` names                                                                                               | EAS project secrets                   | production AAB build (inlined by Expo)                                             |
| `EXPO_TOKEN`                                                                                                                                    | GitHub Actions secret (repo)          | `release-prod-aab.yml` EAS authentication                                          |
| PROD Android signing keystore                                                                                                                   | EAS-managed credentials               | `eas build --profile production`; upload key remains reserved for Play App Signing |
| Firebase config (single production project `wondersprout-759a5`)                                                                                | Firebase console → project settings   | end-to-end API wiring in later stages                                              |

Local generated artifacts (`keystores/`, `release-keystore.jks`, `service-account*.json`, `.env`,
`.env.prod`, `google-services.json`) are all gitignored. There is exactly one Firebase backend; the
QA APK and the production AAB both use it.

## Release runbooks

### QA release APK

1. All work is merged to `qa`.
2. Dispatch **Release QA APK** manually on the `qa` branch.
3. Workflow: gates (typecheck/lint/test/format) → validates QA env (fail-closed) → `expo prebuild`
   → restores `google-services.json` (production Firebase) → applies release signing from secrets →
   `./gradlew assembleRelease`.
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
- Ordinary startup makes **no Firebase network calls** — Firebase Auth and Firestore are
  initialized lazily (guarded initializers return `null` until a signed-in action or a gate read
  touches them), and the root layout boots without any network traffic.
- Auth/session persistence uses device-local Firebase durable persistence (AsyncStorage); no
  session data leaves the device beyond the standard Firebase Auth protocol.
- Content reads go through the `src/data` boundary (bundled provider, offline-first); UI code
  never touches Firestore directly.
