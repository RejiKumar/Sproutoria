import type { SqlDatabase } from '@/db/types';

export interface StoredAdventureRun {
  childId: string;
  adventureId: string;
  stateJson: string;
  updatedAt: number;
}

interface AdventureRunRow {
  childId: string;
  adventureId: string;
  stateJson: string;
  updatedAt: number;
}

/**
 * In-flight adventure snapshots are stored locally, per child. They never sync to the cloud: an
 * interrupted story is a device-local concern (the run resumes in whatever the child has in front of
 * them), and the *durable* truth — which adventures are complete and which rewards were granted —
 * lives in the progression blob, which does sync. Keeping the two apart is what lets a run be
 * discarded on its own without ever threatening an award.
 */
export function createAdventureRunsRepository(db: SqlDatabase) {
  async function upsert(
    parentUid: string,
    childId: string,
    adventureId: string,
    stateJson: string,
    now: number,
  ): Promise<void> {
    await db.runAsync(
      `INSERT INTO adventure_runs (parent_uid, child_id, adventure_id, state_json, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (parent_uid, child_id, adventure_id) DO UPDATE SET
         state_json = excluded.state_json,
         updated_at = excluded.updated_at`,
      [parentUid, childId, adventureId, stateJson, now],
    );
  }

  async function get(
    parentUid: string,
    childId: string,
    adventureId: string,
  ): Promise<StoredAdventureRun | null> {
    const row = await db.getFirstAsync<AdventureRunRow>(
      `SELECT child_id AS childId, adventure_id AS adventureId, state_json AS stateJson,
              updated_at AS updatedAt
       FROM adventure_runs WHERE parent_uid = ? AND child_id = ? AND adventure_id = ?`,
      [parentUid, childId, adventureId],
    );
    return row ?? null;
  }

  async function listByParent(parentUid: string): Promise<StoredAdventureRun[]> {
    const rows = await db.getAllAsync<AdventureRunRow>(
      `SELECT child_id AS childId, adventure_id AS adventureId, state_json AS stateJson,
              updated_at AS updatedAt
       FROM adventure_runs WHERE parent_uid = ?`,
      [parentUid],
    );
    return rows;
  }

  async function remove(parentUid: string, childId: string, adventureId: string): Promise<void> {
    await db.runAsync(
      'DELETE FROM adventure_runs WHERE parent_uid = ? AND child_id = ? AND adventure_id = ?',
      [parentUid, childId, adventureId],
    );
  }

  return { upsert, get, listByParent, remove };
}

export type AdventureRunsRepository = ReturnType<typeof createAdventureRunsRepository>;
