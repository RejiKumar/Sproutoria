## Stage 14: content-management-v1

## 1. Versioning, checksum, and document contract

- [x] 1.1 `src/content/versions.ts`: `compareContentVersions(a, b)` — numeric `major.minor.patch`
  comparison, missing/non-numeric segments read as 0; unit tests (greater/less/equal, patch, malformed)
- [x] 1.2 `src/content/hash.ts`: `stableStringify` (sorted keys at every depth) + `contentChecksum(pack)`
  (FNV-1a 32-bit hex); unit tests (stable across key reordering, changes when content changes)
- [x] 1.3 `src/content/publish.ts`: `ContentDocument { pack; checksum; publishedAt }`,
  `buildContentDocument(pack)`, `validateContentDocument(input)` (recomputes checksum + reuses
  `validateContentPack`); relative imports so the Node CLI can load it; unit tests

## 2. Local cache (`content_packs` migration + repository)

- [x] 2.1 `src/db/migrations.ts`: `SCHEMA_VERSION = 2`, append migration creating
  `content_packs (channel PK, version, checksum, payload_json, published_at, installed_at)`; migration
  test asserts the v2 table works after `runMigrations`
- [x] 2.2 `src/db/repositories/contentPackRepository.ts`: `get(channel)` / `put(record)`; wired into
  `src/db/index.ts` `Repositories`; in-memory-DB tests (roundtrip, upsert overwrite, absent → null)

## 3. Content store and facade

- [x] 3.1 `src/content/store.ts`: zustand store `{ pack, source, bundledVersion, installedVersion,
  lastCheckedAt }` seeded from `BundledContentProvider`; `installRemotePack(pack, at)`,
  `setLastChecked(at)`; `useContentStatus()` selector; unit tests
- [x] 3.2 `src/data/hooks.ts`: `useContentPack()` queryFn reads the store (`['content-pack']` key,
  staleTime Infinity); `hooks.test.tsx` stays green without any database
- [x] 3.3 `src/content/index.ts` barrel re-exporting the public surface

## 4. Refresh pipeline

- [x] 4.1 `src/content/gateway.ts`: `ContentGateway.readContentDocument(channel)` via RNFirebase
  `getDoc` on `content/pack-<channel>`; `createFirestoreContentGateway()`; unit tests with mocked
  firestore (valid doc, absent doc, invalid doc → null)
- [x] 4.2 `src/content/refresh.ts`: `createContentRefresher({ repos, gateway })` →
  `refreshContent(channel)` — validate, checksum, strictly-newer-than-served install policy, `put` +
  store update + `onInstalled`, silent failures, `reportConnectivitySuccess/Failure`,
  `setLastChecked`; unit tests (newer installs, invalid/older/checksum-mismatch rejected, offline
  no-op, onInstalled fired once)
- [x] 4.3 `src/content/service.ts`: `bootstrapContent(repos)` hydrates the store from the cached row
  (local-only) and `refreshAppContent()` (signed-in refresh + `queryClient.invalidateQueries` on
  install); unit tests (hydrate promotes cached remote, no cache → bundled)

## 5. Bootstrap, gateway wiring, and status UI

- [x] 5.1 `src/db/bootstrap.ts`: `useLocalFirstBootstrap` — after `getRepositories()` run
  `bootstrapContent` always; when signed in, fire-and-forget `refreshAppContent()` alongside
  `pullAppChildren`; signed-out startup makes zero network calls
- [x] 5.2 `src/components/content-status.tsx`: read-only row (testID `content-status`) rendering
  bundled vs updated-remote text; component tests (bundled default, remote installed, never blocks)
- [x] 5.3 `app/parent.tsx`: mount `ContentStatus` in a footer slot without changing existing dashboard
  behavior; `parent-route.test.tsx` stays green

## 6. Publish CLI + docs

- [x] 6.1 `scripts/content/publish.ts` (relative imports, `node:fs` I/O): default validate+build;
  `--pack <path>`, `--bump patch|minor|major` (writes `meta.version` back), `--out <path>` (writes
  aggregate document JSON), `--json` errors; exits 0/1; `package.json` adds dev-only `tsx` +
  `@types/node` and `content:publish` script
- [x] 6.2 CLI typechecked + linted; run manually against the bundled JSON (validate passes, checksum
  printed); README Stage 14 section with the publish runbook and least-privilege Firestore `content`
  rules snippet (public read, admin-only write)

## 7. Gates + Evidence

- [x] 7.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`,
  `npm run validate:env -- qa` — all green; full suite count reported
- [x] 7.2 `npx openspec validate content-management-v1 --type change` passes; `acceptance-evidence.md`
  cross-checks every spec scenario to code/tests
- [x] 7.3 No new runtime deps/services; content reads still flow through `src/data`; UI never calls
  Firestore; outbox/coordinator/`content_meta` untouched

## 8. Acceptance

- [x] 8.1 Confirm by test: bundled serves by default and offline; newer valid remote is installed and
  served; older/equal/invalid and checksum-mismatched content is rejected; signed-out startup performs
  no content network call; cached remote survives a cold start offline; status shows bundled then
  remote; CLI validates, bumps, and emits a document the app's shared validation accepts
- [x] 8.2 Confirm git status contains only Stage 14 changes on `qa`; `prod` untouched