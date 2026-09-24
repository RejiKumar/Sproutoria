import type { SqlDatabase } from '@/db/types';

export interface SessionRow {
  parentUid: string;
  childId: string;
  sessionId: string;
  gameId: string;
  gameName: string;
  stars: number;
  xp: number;
  completedAt: number;
}

/** Completed game sessions are scoped by parent + child + deterministic id. */
export function createSessionsRepository(db: SqlDatabase) {
  async function upsert(session: SessionRow): Promise<void> {
    await db.runAsync(
      `INSERT INTO sessions
        (parent_uid, child_id, session_id, game_id, game_name, stars, xp, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (parent_uid, child_id, session_id) DO UPDATE SET
         game_id = excluded.game_id,
         game_name = excluded.game_name,
         stars = excluded.stars,
         xp = excluded.xp,
         completed_at = excluded.completed_at`,
      [
        session.parentUid,
        session.childId,
        session.sessionId,
        session.gameId,
        session.gameName,
        session.stars,
        session.xp,
        session.completedAt,
      ],
    );
  }

  async function listByChild(
    parentUid: string,
    childId: string,
    limit = 20,
  ): Promise<Omit<SessionRow, 'parentUid'>[]> {
    const rows = await db.getAllAsync<Omit<SessionRow, 'parentUid'>>(
      `SELECT
         child_id AS childId,
         session_id AS sessionId,
         game_id AS gameId,
         game_name AS gameName,
         stars,
         xp,
         completed_at AS completedAt
       FROM sessions WHERE parent_uid = ? AND child_id = ?
       ORDER BY completed_at DESC LIMIT ?`,
      [parentUid, childId, limit],
    );
    return rows;
  }

  async function countByChild(parentUid: string, childId: string): Promise<number> {
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM sessions WHERE parent_uid = ? AND child_id = ?',
      [parentUid, childId],
    );
    return Number(row?.count ?? 0);
  }

  async function removeByChild(parentUid: string, childId: string): Promise<void> {
    await db.runAsync('DELETE FROM sessions WHERE parent_uid = ? AND child_id = ?', [
      parentUid,
      childId,
    ]);
  }

  return { upsert, listByChild, countByChild, removeByChild };
}

export type SessionsRepository = ReturnType<typeof createSessionsRepository>;
