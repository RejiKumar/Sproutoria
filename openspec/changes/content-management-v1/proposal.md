# Proposal: content-management-v1

## Why

Content today is frozen inside the binary: `useContentPack` reads a bundled JSON through
`BundledContentProvider`, so shipping a new question, level, or world item requires an app-store
release. The locked architecture calls for Firestore to be the update channel for **aggregate content
documents** (never per-question reads) while media stays bundled on-device. Stage 14 delivers that
channel: the app refreshes one aggregate content document at signed-in startup, validates and caches
it in SQLite, and serves the freshest valid pack through the same `src/data` facade — so new content
can be published by an admin and reach devices without a binary update. An in-repo Node CLI produces
and validates those aggregate documents so publishing is a scripted, test-anchored step.

## What Changes

- **Safe versioned delivery** in `src/content/`: semantic version comparison
  (`compareContentVersions`), a deterministic content checksum (`contentChecksum` over a stable JSON
  serialization), and `selectEffectivePack(bundled, cached)` — the cached remote pack wins only when
  it is structurally valid, checksum-consistent, and strictly newer than the bundled pack; otherwise
  the bundled pack is served. No field-level merges; a remote pack replaces the bundled pack in whole.
- **Aggregate document contract** (`src/content/publish.ts`): `ContentDocument` (`{ pack, checksum,
  publishedAt }`) + `buildContentDocument`/`validateContentDocument`, shared by the app read path and
  the publish CLI so what's published is exactly what the app trusts.
- **App-side pull channel**: a `ContentGateway` (RNFirebase) reads the single aggregate document
  (`content/pack-<locale>`) only when signed in, once per launch, fire-and-forget from
  `useLocalFirstBootstrap`; a `content_packs` SQLite table (migration v2) caches the installed remote
  pack. Network-free hydration promotes a previously cached remote pack at every startup; signed-out
  startup stays fully offline. Failures fall back to bundled or cached content and never notify UI
  layers — one Firestore read per signed-in launch keeps the Spark budget flat.
- **Facade stays the single content door**: `useContentPack()` keeps its API; internally it serves the
  in-memory effective pack and invalidates after an install so screens and the world map pick up new
  content without code changes. All reads still go through `src/data`.
- **Parent-visible content status**: a small read-only status (bundled vs updated-remote version,
  last checked) in the parent area, covered by a component test.
- **CLI/publish tooling** (`scripts/content/`, run via `tsx` dev-only): validate a pack
  (`content:publish --pack <file>`), bump `meta.version` (`--bump patch|minor|major`), and emit the
  Firestore aggregate document to stdout or `--out <file>`. Container keeps **zero new runtime
  dependencies**, zero new services, and documents the least-privilege Firestore rules (read-public
  `content` collection, admin-only writes).

## Capabilities

### New Capabilities

- `content-updates`: App-side effective content pack — bundled default, signed-in one-per-launch
  refresh of the aggregate Firestore content document, SQLite cache + offline hydration, validation /
  version / checksum reconciliation with fallback, query invalidation, and content status.
- `content-publishing`: Pure build / validate / checksum / version-bump utilities plus the Node CLI
  that produces the aggregate Firestore content document an admin publishes.

### Modified Capabilities

- None. `openspec/specs/` contains no main specs yet; this change carries its own delta specs.

## Impact

- **New source**: `src/content/` (versions, hash, publish, store, gateway, refresh, service/select +
  tests), `src/db/repositories/contentPackRepository.ts`, migration v2 in `src/db/migrations.ts`;
  `scripts/content/publish.ts`; `src/components/content-status.tsx` (+ test); minor
  `app/parent.tsx` status readout.
- **Modified source**: `src/data/index.ts` + `hooks.ts` (`useContentPack` queryFn → store-backed,
  still facade-served), `src/db/bootstrap.ts` (`useLocalFirstBootstrap` kicks local hydration + signed-in
  refresh), `src/db/index.ts` (wire new repository), `app.json`/`package.json` (dev-only `tsx`),
  `README.md` (Stage 14 section + publish runbook + Firestore rules snippet).
- **APIs**: `useContentPack()` and every consuming route unchanged; `ContentProvider` untouched.
  Content source remains `@/data` facade; UI never reads Firestore directly.
- **Dependencies**: one dev-only `tsx` (CLI runner); no runtime, service, or backend additions.
- **Tests**: unit (versions, checksum, publish, select/install policy, repository, refresh with a fake
  gateway, store/hydration), component (content status; existing tab/route suites stay green).
- **Out of scope (later stages)**: adaptive learning (15), monetization (16), notifications (17),
  analytics SDKs (18), performance/security hardening (19), accessibility polish (20), release (21).

## Dependencies

12-offline-sync-v1 (SQLite schema + repository pattern + RNFirebase gateway seam + signed-in bootstrap
pull convention), 13-animation-character-v1 (bundled character content that packs may extend, motion
for the status readout reuse), 05-content-model-v1 (the validated `ContentPack` contract this channel
delivers).