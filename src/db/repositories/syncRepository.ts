import type { SqlDatabase } from '@/db/types';
import type { SyncOp, SyncOpKind } from '@/sync/ops';

export interface OutboxRow {
  opId: string;
  parentUid: string;
  kind: SyncOpKind;
  entityId: string;
  payloadJson: string;
  status: 'pending' | 'done';
  attempts: number;
  createdAt: number;
  updatedAt: number;
}

export const OUTBOX_PENDING = 'pending';
export const OUTBOX_DONE = 'done';

export function createSyncRepository(db: SqlDatabase) {
  async function enqueueOp(op: SyncOp): Promise<string> {
    const existing = await db.getFirstAsync<{ opId: string }>(
      `SELECT op_id AS opId FROM outbox
       WHERE kind = ? AND entity_id = ? AND status = 'pending' LIMIT 1`,
      [op.kind, op.entityId],
    );
    if (existing) {
      await db.runAsync(
        `UPDATE outbox
         SET payload_json = ?, attempts = 0, updated_at = ?
         WHERE op_id = ?`,
        [JSON.stringify(op.payload), op.createdAt, existing.opId],
      );
      return existing.opId;
    }
    await db.runAsync(
      `INSERT INTO outbox
        (op_id, parent_uid, kind, entity_id, payload_json, status, attempts, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        op.opId,
        op.parentUid,
        op.kind,
        op.entityId,
        JSON.stringify(op.payload),
        OUTBOX_PENDING,
        op.createdAt,
        op.createdAt,
      ],
    );
    return op.opId;
  }

  async function listPending(): Promise<OutboxRow[]> {
    const rows = await db.getAllAsync<OutboxRow>(
      `SELECT
         op_id AS opId,
         parent_uid AS parentUid,
         kind,
         entity_id AS entityId,
         payload_json AS payloadJson,
         status,
         attempts,
         created_at AS createdAt,
         updated_at AS updatedAt
       FROM outbox WHERE status = 'pending' ORDER BY created_at ASC, op_id ASC`,
    );
    return rows;
  }

  async function countPending(): Promise<number> {
    const row = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) AS count FROM outbox WHERE status = 'pending'",
    );
    return Number(row?.count ?? 0);
  }

  async function markDone(opId: string, at: number): Promise<void> {
    await db.runAsync('UPDATE outbox SET status = ?, updated_at = ? WHERE op_id = ?', [
      OUTBOX_DONE,
      at,
      opId,
    ]);
  }

  async function bumpAttempts(opId: string, attempts: number, at: number): Promise<void> {
    await db.runAsync('UPDATE outbox SET attempts = ?, updated_at = ? WHERE op_id = ?', [
      attempts,
      at,
      opId,
    ]);
  }

  async function dropOp(opId: string): Promise<void> {
    await db.runAsync('DELETE FROM outbox WHERE op_id = ?', [opId]);
  }

  async function getSyncMeta(key: string): Promise<unknown | null> {
    const row = await db.getFirstAsync<{ valueJson: string }>(
      'SELECT value_json AS valueJson FROM sync_meta WHERE key = ?',
      [key],
    );
    if (!row) {
      return null;
    }
    try {
      return JSON.parse(row.valueJson) as unknown;
    } catch {
      return null;
    }
  }

  async function setSyncMeta(key: string, value: unknown): Promise<void> {
    await db.runAsync(
      `INSERT INTO sync_meta (key, value_json) VALUES (?, ?)
       ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json`,
      [key, JSON.stringify(value)],
    );
  }

  return {
    enqueueOp,
    listPending,
    countPending,
    markDone,
    bumpAttempts,
    dropOp,
    getSyncMeta,
    setSyncMeta,
  };
}

export type SyncRepository = ReturnType<typeof createSyncRepository>;
