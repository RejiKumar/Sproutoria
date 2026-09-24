## Context

Content is currently frozen into the binary: `useContentPack` resolves `BundledContentProvider`
(static JSON), so an admin cannot ship a new question, level, world item, or character without an
app-store release. Stage 12 left a ready foundation: SQLite + repository pattern, an RNFirebase
gateway seam, and a signed-in background pull convention in `useLocalFirstBootstrap`. The locked
architecture prescribes the update mechanism: Firestore holds **aggregate content documents** (one
document = one content pack; never per-question reads), media stays bundled, and ordinary gameplay
runs on-device. Stage 14 implements that channel plus the admin-side publish tooling.

## Goals / Non-Goals

**Goals:**
- New content reaches devices without a binary update, via one validated aggregate Firestore document.
- Effective content is always resolvable offline: bundled by default, cached remote pack when newer.
- All content reads still flow through the `src/data` facade; UI never touches Firestore.
- One Firestore read per signed-in launch; signed-out startup stays network-free.
- Tested, scriptable admin workflow: validate, bump, and emit the aggregate document.
- Zero new runtime dependencies, zero new services (Spark tier unchanged).

**Non-Goals:**
- No field-level/partial merges — a remote pack replaces the bundled pack in whole.
- No per-question/localization/asset over the air (media stays bundled; later stages own those).
- No admin web app or parent-gated in-app editor — publish flow is an in-repo CLI with a runbook.
- No version pinning per child, A/B trial packs, or rules-driven visibility (later stages).
- No later-stage scope: adaptive learning (15), monetization (16), notifications (17), analytics
  SDKs (18), performance/security hardening (19).

## Decisions

### 1. Effective content lives in a zustand store seeded from the bundled pack
`src/content/store.ts` holds `{ pack, source, bundledVersion, installedVersion, lastCheckedAt }`,
seeded synchronously from `BundledContentProvider` at import, plus `installRemotePack(pack, at)` and
`setLastChecked(at)`. `useContentPack()` (in the `src/data` facade) becomes a store read:
`queryFn: () => useContentStore.getState().pack`. SQLite is written only by the refresh path.
- Rationale: content is ready before any async I/O, existing tab/route/hook tests keep passing without
  a database, and a refresh install is a single synchronous store update followed by a query
  invalidation. DB is the durable cache; the store is the live cache.

### 2. Pure versioning + checksum (`src/content/versions.ts`, `src/content/hash.ts`)
`compareContentVersions(a, b): -1 | 0 | 1` compares `major.minor.patch` numerically (missing /
non-numeric segments read as 0). `contentChecksum(pack)` is FNV-1a 32-bit hex over a stable JSON
serialization (`stableStringify` sorts object keys at every depth), so the checksum is content-only
and reordering-insensitive. Not security — it detects accidental corruption/typos, cheaply and without
a crypto dependency.
- Rationale: install decisions need a deterministic "is strictly newer" test and an integerity
  fingerprint the publish side can reproduce exactly.

### 3. Aggregate document contract (`src/content/publish.ts`)
`ContentDocument = { pack: ContentPack; checksum: string; publishedAt: number }`.
`buildContentDocument(pack)` emits `{ pack, checksum: contentChecksum(pack), publishedAt: Date.now() }`.
`validateContentDocument(input)` checks the three fields, runs `validateContentPack` on `pack`, and
recomputes the checksum. This single shared function validates both the publish output and anything
the app reads from Firestore — what's published is exactly what the app trusts.
- Rationale: one source of trust; the CLI and the gateway parse path cannot drift apart.

### 4. Content gateway (RNFirebase read)
`src/content/gateway.ts`: `ContentGateway.readContentDocument(channel)` reads
`doc(getFirestore(), 'content', 'pack-<channel>')`, returns `null` when absent, and
`validateContentDocument` on the snapshot, returning the document or `null`. Mirrors the existing
`cloudGateway.ts` seam so jest mocks `getDoc`/`getDocs` exactly like it already mocks the firestore
module.
- Rationale: consistent with the Stage 12 gateway pattern; the read path is separate from the write
  outbox path because content is a global publish channel, not a per-parent sync op.

### 5. SQLite cache (`content_packs` table + repository, migration v2)
Migration 2 adds `content_packs (channel PK, version, checksum, payload_json, published_at,
installed_at)`. `createContentPackRepository` exposes `get(channel)` and `put(record)`. The existing
`content_meta` table stays untouched (kept by Stage 12 for bundled metadata; existing tests remain).
- Rationale: one row per locale channel, self-contained payload, cheap PK lookup; no schema churn on
  the tables other layers depend on.

### 6. Refresh with a strict install policy
`src/content/refresh.ts`: `createContentRefresher({ repos, gateway })` →
`refreshContent(channel)`. It reads the document, validates it (`validateContentDocument`), and installs
only when no remote is cached yet **or** the remote version is strictly newer than the currently served
pack (`compareContentVersions`). On install it `put`s the row, updates the store, and calls an
`onInstalled` callback (bootstrap invalidates the `['content-pack']` query). Every failure path is
silent: `reportConnectivityFailure`/`Success` keeps the offline banner truthful, and one
`setLastChecked` records the attempt. The coordinator never blocks and never retries in a loop — one
best-effort pass per launch.
- Rationale: bounded cost (1 read), deterministic upgrades only, offline/absent/invalid are no-ops, and
  gameplay is never coupled to content sync.

### 7. Bootstrap: local hydrate always, remote refresh only when signed in
`useLocalFirstBootstrap` gains a `bootstrapContent` step after `getRepositories()`: (a) always — read
the cached row and `installRemotePack` when it is valid and newer than bundled (network-free), (b) only
when signed in — fire-and-forget `refreshContent`, exactly like `pullAppChildren`. Signed-out startup
still performs zero network work; the Firestore read happens only on signed-in launches.
- Rationale: preserves the Stage 01/12 startup guarantee while making offline launches serve the last
  published pack the moment it is cached locally.

### 8. Content status (read-only, parent area)
`src/components/content-status.tsx` renders `useContentStatus()` (from the store): bundled →
"Content <bundledVersion> · bundled"; remote → "Content <installedVersion> · updated" + timestamp.
Placed in `app/parent.tsx` as a small footer row. Never touches gameplay; covered by a component test.
- Rationale: admins/parents can see which content version the device serves without any child-facing
  surface depending on it.

### 9. Publish CLI via `tsx` (dev-only runner)
`scripts/content/publish.ts` (TypeScript) imports the shared publish module by **relative import**
(`../../src/content/publish`) so it resolves under Node regardless of tsconfig path mapping, performs
file I/O, and exposes: default `validate` (+ build summary), `--pack <path>` (default the bundled JSON),
`--bump patch|minor|major` (writes `meta.version` back into the file before validation), `--out <path>`
(writes the aggregate document JSON), and `--json` (machine-readable errors). Add dev-only
`tsx` + `@types/node`; npm script `content:publish`. No runtime/bundle impact (devDependencies).
- Rationale: a real Node CLI reusing the exact app-shared logic (no duplicated validation), typed, linted,
  and test-anchored; `tsx` is the established zero-config way to run TypeScript from Node here.

### 10. Firestore rules and runbook (documented, not deployed)
The README Stage 14 section documents the publish runbook and the least-privilege rules for the
`content` collection — public read (clients fetch the aggregate doc offline) and admin-claim-only write
(`request.auth.token.admin == true`) — with a note that rules deployment is a manual admin step that must
QA/PROD separately. No `firestore.rules` file is added or auto-deployed.
- Rationale: Stage 14 is app + tooling; deploying security rules belongs to the manual release flow,
  and the requirement is to document the correct least-privilege posture.

## Files

- New: `src/content/{store,versions,hash,publish,gateway,refresh,index}.ts` (+ `src/content/__tests__/`),
  `src/db/repositories/contentPackRepository.ts`, `src/components/content-status.tsx` (+ test),
  `scripts/content/publish.ts`, `openspec/changes/content-management-v1/*`.
- Modified: `src/db/migrations.ts` (v2), `src/db/index.ts` (wire repository), `src/data/hooks.ts`
  (+ test), `src/db/bootstrap.ts`, `app/_layout.tsx` (no change expected — bootstrap signature kept),
  `app/parent.tsx` (status row), `jest.setup.js` (no change expected), `package.json` (+ devDeps +
  `content:publish` script), `README.md` (Stage 14 + runbook + rules snippet).
- Untouched: `ContentProvider`/`BundledContentProvider` contracts, `src/data/bundled/content-pack.json`,
  `content_meta`, the sync outbox/coordinator.