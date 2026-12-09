## Acceptance Evidence — content-management-v1

Cross-check of every scenario in the two delta specs against the implemented code, plus gate results.

### `content-updates` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Versioned content resolution — bundled pack serves when no remote content exists | `useContentStore` is seeded from `BundledContentProvider` (`src/content/store.ts`), so `useContentPack()` resolves the bundled pack with zero network. Tests: `store.test.ts` (bundled default), `hooks.test.tsx` (bundled `0.3.0` resolved through the query layer), `service.test.ts` (no cache → `bundled`). |
| — newer valid remote content is served | `bootstrapContent` (local hydration) and `createContentRefresher` (fetch path) install a remote pack only after `validateContentDocument` passes (structure + `contentChecksum` consistency) and `compareContentVersions(remote, served) > 0`. Tests: `service.test.ts` (cached remote promoted and served), `refresh.test.ts` (newer valid remote installed + cached), `hooks.test.tsx` (store-backed query serves `0.4.0`). |
| — equal or older remote content is ignored | `compareContentVersions <= 0` → `setLastChecked` only, never install. Tests: `refresh.test.ts` (equal `0.3.0` rejected; no downgrade below a served `0.6.0`), `service.test.ts` (older cached payload not hydrated). |
| Signed-in aggregate content refresh — refresh installs a valid newer pack | `refreshAppContent` (signed-in, fire-and-forget) → `createFirestoreContentGateway` reads **one** document `content/pack-en`; on strict-newer valid install it writes the SQLite row, flips the store, fires `onInstalled` → `queryClient.invalidateQueries(['content-pack'])`, and reports connectivity success. Test: `service.test.ts` (mocked `getDoc` → `0.6.0` installed + cached). |
| — invalid or mismatched document is rejected | The gateway returns `null` for documents failing `validateContentDocument` (tampered checksum, wrong shape); refresh treats `null` as no-op. Tests: `gateway.test.ts` (invalid/tampered → null), `service.test.ts` (tampered cache checksum rejected). |
| — offline, absent, or same-version refresh is a no-op | Refresh failures are caught, flip connectivity to offline, set `lastCheckedAt`, and never throw — child/gameplay screens are unaffected. Tests: `refresh.test.ts` (absent doc → no-op, offline error → silent no-op). |
| — signed-out startup performs no content network call | `useLocalFirstBootstrap` (`src/db/bootstrap.ts`) always runs local `bootstrapContent(repos)`; `refreshAppContent` and `pullAppChildren` are only reached after the `uid` guard. Signed-out boot consults SQLite only. |
| Local caching with offline fallback — offline launch serves the cached remote pack | An installed remote pack is persisted to `content_packs` (migration v2, `contentPackRepository.put`); `bootstrapContent` re-hydrates the store from the cache on the next (offline) boot. Tests: `migrations.test.ts` (v2 table), `repositories.test.ts` (roundtrip/upsert/absent), `service.test.ts` (cached remote hydrated → served). |
| — fresh offline install serves bundled content | No valid cache row → `bootstrapContent` returns `false` and the store keeps the bundled pack. Tests: `service.test.ts` (no cache → bundled, tampered cache → bundled). |
| Content status for parents — status shows bundled content before any update | `ContentStatus` (`src/components/content-status.tsx`, testID `content-status`) renders "Bundled content v0.3.0" when `source === 'bundled'`; mounted in `app/parent.tsx` footer. Tests: `content-status.test.tsx` (bundled default). |
| — status reflects an installed remote pack | Rendering switches to "Content updated to vX.Y.Z" when `installRemotePack` set `source: 'remote'`, driven by `useContentStatus` (`bundledVersion`/`installedVersion`/`lastCheckedAt`). Tests: `content-status.test.tsx` (remote installed). Status is a read-only row — no interaction, no gameplay impact. |

### `content-publishing` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Aggregate document build — valid pack builds into a single document | `buildContentDocument(pack)` produces `{ pack, checksum, publishedAt }` (`src/content/publish.ts`); the CLI builds it from any validating pack. Tests: `publish.test.ts` (document shape, checksum echo), `scripts/content/__tests__/publish-cli.test.ts` (real CLI emits a document the shared `validateContentDocument` accepts). |
| — identical content yields the identical checksum | `contentChecksum` uses `stableStringify` (sorted keys at every depth) + FNV-1a. Tests: `hash.test.ts` (stable across key reordering, changes when content changes). |
| Publish-time validation — a valid pack validates successfully | CLI validates with the shared `validateContentPack` before building; success prints pack name/version/locale (+ checksum). Tests: `publish-cli.test.ts` (summary line), manual run: `content:publish -> pack="wondersprout-seed-v3" locale=en version=0.3.1 checksum=sha-fnv1a:82c28601`. |
| — an invalid pack fails without emitting | CLI prints every `{ path, message }` violation and exits `1` without writing; `--out` is only reached on success. Verified manually (missing `--pack`, invalid `--bump` both exit `1`). |
| Semantic version bumping — patching bumps the patch segment | `bumpContentVersion('0.3.0', 'patch') => '0.3.1'`. Tests: `versions.test.ts` (patch/minor/major), `publish-cli.test.ts` (`--bump patch` on the bundled `0.3.0` produces `0.3.1`). |
| — minor bump resets the patch segment | `bumpContentVersion('0.3.5', 'minor') => '0.4.0'`. Tests: `versions.test.ts`. A bump can only ever increase a version by construction. |

### Gates

| Gate | Result |
| ---- | ------ |
| `npm run typecheck` | pass |
| `npm run lint` | pass (0 problems) |
| `npm run format:check` | pass |
| `npm test` | 61 suites / 345 tests pass |
| `npx expo-doctor` | 21/21 checks pass |
| `npm run validate:env -- qa` | OK (label=qa) |
| `npx openspec validate content-management-v1 --type change` | pass |
| New runtime deps / services | none; dev-only `tsx` + `@types/node` for the publish CLI (`content:publish` script) |
| Cost guardrails | unchanged — Spark free tier, one aggregate `getDoc` per signed-in launch, no new services |
| Domain layering | content reads still go through `src/data` (`useContentPack`); UI never touches Firestore; outbox / sync coordinator / `content_meta` untouched; Firebase rules documented, not deployed |