import type { SqlDatabase } from '@/db/types';

export interface ContentMetaRecord {
  contentKey: string;
  version: string;
  checksum: string;
  updatedAt: number;
}

export function createContentRepository(db: SqlDatabase) {
  async function get(contentKey: string): Promise<ContentMetaRecord | null> {
    const row = await db.getFirstAsync<ContentMetaRecord>(
      `SELECT
         content_key AS contentKey,
         version,
         checksum,
         updated_at AS updatedAt
       FROM content_meta WHERE content_key = ?`,
      [contentKey],
    );
    return row ?? null;
  }

  async function upsert(record: ContentMetaRecord): Promise<void> {
    await db.runAsync(
      `INSERT INTO content_meta (content_key, version, checksum, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT (content_key) DO UPDATE SET
         version = excluded.version,
         checksum = excluded.checksum,
         updated_at = excluded.updated_at`,
      [record.contentKey, record.version, record.checksum, record.updatedAt],
    );
  }

  return { get, upsert };
}

export type ContentRepository = ReturnType<typeof createContentRepository>;
