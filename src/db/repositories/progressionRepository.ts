import type { SqlDatabase } from '@/db/types';
import { normaliseProgression, type ProgressionState } from '@/progression/types';

export interface StoredProgression {
  state: ProgressionState;
  revision: number;
  updatedAt: number;
}

interface ProgressionRow {
  stateJson: string;
  revision: number;
  updatedAt: number;
}

/**
 * Per-child progression is stored as a single JSON blob. The child's whole
 * state (games, skills, sessions, collected rewards, world items) is written
 * together, which keeps sync coarse-grained (one Firestore write per child
 * change, never per question/answer/tap) and trivially consistent. Rows are
 * scoped by parent so repeated slot ids across accounts never collide.
 */
export function createProgressionRepository(db: SqlDatabase) {
  async function get(parentUid: string, childId: string): Promise<StoredProgression | null> {
    const row = await db.getFirstAsync<ProgressionRow>(
      `SELECT state_json AS stateJson, revision, updated_at AS updatedAt
       FROM progression WHERE parent_uid = ? AND child_id = ?`,
      [parentUid, childId],
    );
    if (!row) {
      return null;
    }
    try {
      return {
        // Normalised so a row written before `rewardedUnlocks` / `completedSessionIds` existed
        // hydrates with those arrays repaired instead of crashing on undefined access.
        state: normaliseProgression(JSON.parse(row.stateJson)),
        revision: row.revision,
        updatedAt: row.updatedAt,
      };
    } catch {
      return null;
    }
  }

  async function upsert(parentUid: string, childId: string, state: ProgressionState, now: number) {
    const existing = await get(parentUid, childId);
    const revision = (existing?.revision ?? 0) + 1;
    await db.runAsync(
      `INSERT INTO progression (parent_uid, child_id, state_json, revision, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (parent_uid, child_id) DO UPDATE SET
         state_json = excluded.state_json,
         revision = excluded.revision,
         updated_at = excluded.updated_at`,
      [parentUid, childId, JSON.stringify(state), revision, now],
    );
    return { revision };
  }

  async function getAll(
    parentUid: string,
  ): Promise<{ childId: string; state: ProgressionState }[]> {
    const rows = await db.getAllAsync<{ childId: string; stateJson: string }>(
      'SELECT child_id AS childId, state_json AS stateJson FROM progression WHERE parent_uid = ?',
      [parentUid],
    );
    return rows
      .map((row) => {
        try {
          return { childId: row.childId, state: JSON.parse(row.stateJson) as ProgressionState };
        } catch {
          return null;
        }
      })
      .filter((entry): entry is { childId: string; state: ProgressionState } => entry !== null);
  }

  async function remove(parentUid: string, childId: string): Promise<void> {
    await db.runAsync('DELETE FROM progression WHERE parent_uid = ? AND child_id = ?', [
      parentUid,
      childId,
    ]);
  }

  return { get, upsert, getAll, remove };
}

export type ProgressionRepository = ReturnType<typeof createProgressionRepository>;
