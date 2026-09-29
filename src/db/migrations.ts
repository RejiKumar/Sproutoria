import type { SqlDatabase } from '@/db/types';

/**
 * The current schema version. Each applied migration advances `PRAGMA
 * user_version` by exactly one so re-running `runMigrations` is a no-op.
 */
export const SCHEMA_VERSION = 5;

const MIGRATIONS: string[] = [
  // v1: local-first stone set — children, per-child progression blob, bounded
  // sessions, bundled content metadata, sync metadata, and the persisted outbox.
  `
  CREATE TABLE IF NOT EXISTS children (
    parent_uid TEXT NOT NULL,
    child_id TEXT NOT NULL,
    nickname TEXT NOT NULL,
    avatar_id TEXT NOT NULL,
    age_band TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (parent_uid, child_id)
  );
  CREATE INDEX IF NOT EXISTS idx_children_parent ON children (parent_uid, child_id);

  CREATE TABLE IF NOT EXISTS progression (
    parent_uid TEXT NOT NULL,
    child_id TEXT NOT NULL,
    state_json TEXT NOT NULL,
    revision INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (parent_uid, child_id)
  );

  CREATE TABLE IF NOT EXISTS sessions (
    parent_uid TEXT NOT NULL,
    child_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    game_id TEXT NOT NULL,
    game_name TEXT NOT NULL,
    stars INTEGER NOT NULL,
    xp INTEGER NOT NULL,
    completed_at INTEGER NOT NULL,
    PRIMARY KEY (parent_uid, child_id, session_id)
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_child ON sessions (child_id, completed_at DESC);

  CREATE TABLE IF NOT EXISTS content_meta (
    content_key TEXT PRIMARY KEY NOT NULL,
    version TEXT NOT NULL,
    checksum TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sync_meta (
    key TEXT PRIMARY KEY NOT NULL,
    value_json TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS outbox (
    op_id TEXT PRIMARY KEY NOT NULL,
    parent_uid TEXT NOT NULL,
    kind TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    status TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox (status, created_at);
  `,
  // v2: installed remote content pack cache — one row per locale channel holding
  // the validated payload of the aggregate Firestore content document.
  `
  CREATE TABLE IF NOT EXISTS content_packs (
    channel TEXT PRIMARY KEY NOT NULL,
    version TEXT NOT NULL,
    checksum TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    published_at INTEGER NOT NULL,
    installed_at INTEGER NOT NULL
  );
  `,
  // v3: local, non-synced adventure snapshots — see AdventureRunsRepository. The
  // durable completed-adventure record stays in the progression blob, so this
  // table can be wiped without ever threatening a granted reward.
  `
  CREATE TABLE IF NOT EXISTS adventure_runs (
    parent_uid TEXT NOT NULL DEFAULT '',
    child_id TEXT NOT NULL,
    adventure_id TEXT NOT NULL,
    state_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (parent_uid, child_id, adventure_id)
  );
  CREATE INDEX IF NOT EXISTS idx_adventure_runs_child ON adventure_runs (child_id, updated_at DESC);
  `,
  // v4: child-authored creations — Wonder Workshop output, local and per child. Like adventure
  // runs they never sync: a creation is the child's own record, and its durable home is the
  // on-device store it was saved from.
  `
  CREATE TABLE IF NOT EXISTS creations (
    parent_uid TEXT NOT NULL DEFAULT '',
    child_id TEXT NOT NULL,
    creation_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    pack_name TEXT NOT NULL,
    level_id TEXT NOT NULL,
    game_id TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    input TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (parent_uid, child_id, creation_id)
  );
  CREATE INDEX IF NOT EXISTS idx_creations_child ON creations (child_id, created_at DESC);
  `,
  // v5: real-world quest lifecycle, one record per child+quest. Like creations it is local-only: the
  // record's meaning lives on the device, and the reward grant it ultimately triggers lands in
  // progression (which already syncs). The row is a state-machine snapshot, so the same upsert that
  // writes a request also writes its confirmation — there is no second table to keep in step.
  `
  CREATE TABLE IF NOT EXISTS quest_records (
    parent_uid TEXT NOT NULL DEFAULT '',
    child_id TEXT NOT NULL,
    quest_id TEXT NOT NULL,
    scope TEXT NOT NULL,
    state TEXT NOT NULL,
    requested_at INTEGER,
    confirmed_at INTEGER,
    PRIMARY KEY (parent_uid, child_id, quest_id)
  );
  CREATE INDEX IF NOT EXISTS idx_quest_records_child ON quest_records (child_id, state);
  `,
];

/**
 * Applies any pending migrations in order and records the resulting version.
 * Errors leave the version untouched so a failed migration is retried next time.
 */
export async function runMigrations(db: SqlDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = Math.max(0, Number(row?.user_version ?? 0));
  for (let version = current; version < MIGRATIONS.length; version += 1) {
    const script = MIGRATIONS[version];
    if (script) {
      await db.execAsync(script);
    }
  }
  if (current < MIGRATIONS.length) {
    await db.runAsync(`PRAGMA user_version = ${MIGRATIONS.length}`);
  }
}
