import type { SqlDatabase } from '@/db/types';
import type { ChildProfile } from '@/parents/types/profile';

interface ChildRow {
  childId: string;
  nickname: string;
  avatarId: string;
  ageBand: string;
  createdAt: number;
  updatedAt: number;
}

function toProfile(row: ChildRow): ChildProfile {
  return {
    childId: row.childId,
    nickname: row.nickname,
    avatarId: row.avatarId as ChildProfile['avatarId'],
    ageBand: row.ageBand as ChildProfile['ageBand'],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const LIST_SQL = `
  SELECT
    child_id AS childId,
    nickname,
    avatar_id AS avatarId,
    age_band AS ageBand,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM children
`;

/**
 * Child profiles are scoped by parent: the slot ids (`slot0`..`slot2`) only
 * repeat per parent, so the identity of a local child is (parent_uid,
 * child_id).
 */
export function createChildrenRepository(db: SqlDatabase) {
  async function listByParent(parentUid: string): Promise<ChildProfile[]> {
    const rows = await db.getAllAsync<ChildRow>(
      `${LIST_SQL} WHERE parent_uid = ? ORDER BY created_at ASC`,
      [parentUid],
    );
    return rows.map(toProfile);
  }

  async function get(childId: string, parentUid: string): Promise<ChildProfile | null> {
    const row = await db.getFirstAsync<ChildRow>(
      `${LIST_SQL} WHERE parent_uid = ? AND child_id = ?`,
      [parentUid, childId],
    );
    return row ? toProfile(row) : null;
  }

  async function upsert(profile: ChildProfile, parentUid: string): Promise<void> {
    await db.runAsync(
      `INSERT INTO children
        (parent_uid, child_id, nickname, avatar_id, age_band, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (parent_uid, child_id) DO UPDATE SET
         nickname = excluded.nickname,
         avatar_id = excluded.avatar_id,
         age_band = excluded.age_band,
         updated_at = excluded.updated_at`,
      [
        parentUid,
        profile.childId,
        profile.nickname,
        profile.avatarId,
        profile.ageBand,
        profile.createdAt,
        profile.updatedAt,
      ],
    );
  }

  async function remove(childId: string, parentUid: string): Promise<void> {
    await db.runAsync('DELETE FROM children WHERE parent_uid = ? AND child_id = ?', [
      parentUid,
      childId,
    ]);
  }

  async function countByParent(parentUid: string): Promise<number> {
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM children WHERE parent_uid = ?',
      [parentUid],
    );
    return Number(row?.count ?? 0);
  }

  return { listByParent, get, upsert, remove, countByParent };
}

export type ChildrenRepository = ReturnType<typeof createChildrenRepository>;
