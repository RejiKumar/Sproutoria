import type { SqlDatabase } from '@/db/types';

export interface StoredCreationRow {
  childId: string;
  creationId: string;
  kind: string;
  packName: string;
  levelId: string;
  gameId: string;
  title: string;
  input: string;
  createdAt: number;
}

interface CreationRow extends StoredCreationRow {
  parentUid: string;
}

/**
 * Child-authored creations live in local SQLite, scoped by parent + child + creation id. They never
 * sync to the cloud (a creation is the child's own record; there is no server home for it), which is
 * exactly why the ON CONFLICT upsert is idempotent: re-saving the same creation id is a no-op write.
 */
export function createCreationsRepository(db: SqlDatabase) {
  async function upsert(row: CreationRow): Promise<void> {
    await db.runAsync(
      `INSERT INTO creations
        (parent_uid, child_id, creation_id, kind, pack_name, level_id, game_id, title, input, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (parent_uid, child_id, creation_id) DO UPDATE SET
         kind = excluded.kind,
         pack_name = excluded.pack_name,
         level_id = excluded.level_id,
         game_id = excluded.game_id,
         title = excluded.title,
         input = excluded.input,
         created_at = excluded.created_at`,
      [
        row.parentUid,
        row.childId,
        row.creationId,
        row.kind,
        row.packName,
        row.levelId,
        row.gameId,
        row.title,
        row.input,
        row.createdAt,
      ],
    );
  }

  async function listByParent(parentUid: string): Promise<StoredCreationRow[]> {
    const rows = await db.getAllAsync<StoredCreationRow>(
      `SELECT
         child_id AS childId,
         creation_id AS creationId,
         kind,
         pack_name AS packName,
         level_id AS levelId,
         game_id AS gameId,
         title,
         input,
         created_at AS createdAt
       FROM creations WHERE parent_uid = ? ORDER BY created_at DESC`,
      [parentUid],
    );
    return rows;
  }

  async function removeByChild(parentUid: string, childId: string): Promise<void> {
    await db.runAsync('DELETE FROM creations WHERE parent_uid = ? AND child_id = ?', [
      parentUid,
      childId,
    ]);
  }

  return { upsert, listByParent, removeByChild };
}

export type CreationsRepository = ReturnType<typeof createCreationsRepository>;
