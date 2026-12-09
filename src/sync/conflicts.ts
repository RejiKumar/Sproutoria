import { mapFirestoreError } from '@/parents/errors';
import { MAX_OUTBOX_ATTEMPTS } from '@/sync/ops';
import type { SyncOpKind } from '@/sync/ops';

export type ConflictResolution = 'retry' | 'drop';

export interface ConflictContext {
  kind: SyncOpKind;
  attempts: number;
  error?: unknown;
}

/**
 * Deterministic conflict policy applied per outbox operation.
 *
 * - `progression.sync` / `session.append` never drop: they are idempotent
 *   (keyed by child id + revision / deterministic session id) and are retried
 *   until the attempt ceiling.
 * - `child.delete` is retried: deleting an already-removed doc is a no-op
 *   success, so retries converge.
 * - `child.upsert` drops when the server refuses the write
 *   (`permission-denied`/`aborted`): the cloud is authoritative for slots, so
 *   the local row is provisional and the next pull converges it.
 * - Any op past `MAX_OUTBOX_ATTEMPTS` is dropped to keep the outbox bounded.
 */
export function resolveConflict(context: ConflictContext): ConflictResolution {
  const { kind, attempts, error } = context;
  if (attempts >= MAX_OUTBOX_ATTEMPTS) {
    return 'drop';
  }
  if (kind === 'child.upsert') {
    const mapped = error ? mapFirestoreError(error) : null;
    if (mapped?.kind === 'conflict') {
      return 'drop';
    }
  }
  return 'retry';
}
