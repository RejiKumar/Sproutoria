import type { SqlDatabase } from '@/db/types';

export interface StoredQuestRecordRow {
  childId: string;
  questId: string;
  scope: string;
  state: string;
  requestedAt: number | null;
  confirmedAt: number | null;
}

interface QuestRow extends StoredQuestRecordRow {
  parentUid: string;
}

/**
 * Quest lifecycle rows live in local SQLite, scoped by parent + child + quest id, and never sync: a
 * quest is a record the child and parent act on together on this device, and the confirmed reward
 * grant flows through progression (which does sync). The upsert is idempotent on the primary key, so
 * re-writing a record (e.g. a double confirmation) is a no-op write.
 */
export function createQuestsRepository(db: SqlDatabase) {
  async function upsert(row: QuestRow): Promise<void> {
    await db.runAsync(
      `INSERT INTO quest_records
        (parent_uid, child_id, quest_id, scope, state, requested_at, confirmed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (parent_uid, child_id, quest_id) DO UPDATE SET
         scope = excluded.scope,
         state = excluded.state,
         requested_at = excluded.requested_at,
         confirmed_at = excluded.confirmed_at`,
      [
        row.parentUid,
        row.childId,
        row.questId,
        row.scope,
        row.state,
        row.requestedAt,
        row.confirmedAt,
      ],
    );
  }

  async function listByParent(parentUid: string): Promise<StoredQuestRecordRow[]> {
    const rows = await db.getAllAsync<StoredQuestRecordRow>(
      `SELECT
         child_id AS childId,
         quest_id AS questId,
         scope,
         state,
         requested_at AS requestedAt,
         confirmed_at AS confirmedAt
       FROM quest_records WHERE parent_uid = ? ORDER BY child_id, quest_id`,
      [parentUid],
    );
    return rows;
  }

  async function removeByChild(parentUid: string, childId: string): Promise<void> {
    await db.runAsync('DELETE FROM quest_records WHERE parent_uid = ? AND child_id = ?', [
      parentUid,
      childId,
    ]);
  }

  return { upsert, listByParent, removeByChild };
}

export type QuestsRepository = ReturnType<typeof createQuestsRepository>;
