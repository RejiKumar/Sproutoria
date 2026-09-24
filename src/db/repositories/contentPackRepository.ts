import type { SqlDatabase } from '@/db/types';

export interface InstalledContentPackRecord {
  channel: string;
  version: string;
  checksum: string;
  payloadJson: string;
  publishedAt: number;
  installedAt: number;
}

export function createContentPackRepository(db: SqlDatabase) {
  async function get(channel: string): Promise<InstalledContentPackRecord | null> {
    const row = await db.getFirstAsync<InstalledContentPackRecord>(
      `SELECT
         channel,
         version,
         checksum,
         payload_json AS payloadJson,
         published_at AS publishedAt,
         installed_at AS installedAt
       FROM content_packs WHERE channel = ?`,
      [channel],
    );
    return row ?? null;
  }

  async function put(record: InstalledContentPackRecord): Promise<void> {
    await db.runAsync(
      `INSERT INTO content_packs (channel, version, checksum, payload_json, published_at, installed_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (channel) DO UPDATE SET
         version = excluded.version,
         checksum = excluded.checksum,
         payload_json = excluded.payload_json,
         published_at = excluded.published_at,
         installed_at = excluded.installed_at`,
      [
        record.channel,
        record.version,
        record.checksum,
        record.payloadJson,
        record.publishedAt,
        record.installedAt,
      ],
    );
  }

  return { get, put };
}

export type ContentPackRepository = ReturnType<typeof createContentPackRepository>;
