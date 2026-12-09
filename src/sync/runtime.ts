import { createRepositories, getSqlDatabase, runMigrations, type Repositories } from '@/db';
import { createFirestoreCloudGateway } from '@/sync/cloudGateway';
import { createSyncCoordinator, type SyncCoordinator } from '@/sync/coordinator';

let repositories: Repositories | null = null;
let coordinator: SyncCoordinator | null = null;

/**
 * Resolves the app-wide repository set, opening + migrating SQLite exactly once
 * (no network traffic; safe during startup). Callers that already hold an open
 * database can resolve and reuse the same instance.
 */
export async function getRepositories(): Promise<Repositories> {
  if (!repositories) {
    const db = await getSqlDatabase();
    await runMigrations(db);
    repositories = createRepositories(db);
  }
  return repositories;
}

export async function getSyncCoordinator(): Promise<SyncCoordinator> {
  if (!coordinator) {
    coordinator = createSyncCoordinator(await getRepositories(), createFirestoreCloudGateway());
  }
  return coordinator;
}

/**
 * Fire-and-forget sync trigger used by hooks and stores. Never awaited by
 * gameplay: a failed sync only coalesces back into the outbox for the next
 * trigger.
 */
export function requestAppSync(): void {
  void getSyncCoordinator()
    .then((sync) => sync.requestSync())
    .catch(() => undefined);
}

export async function pullAppChildren(parentUid: string): Promise<void> {
  const sync = await getSyncCoordinator();
  await sync.pullNow(parentUid);
}

export type { CloudWriteGateway } from '@/sync/cloudGateway';
export type { SyncCoordinator } from '@/sync/coordinator';
export { useSyncStatus } from '@/sync/coordinator';
export { createFirestoreCloudGateway } from '@/sync/cloudGateway';
export { createSyncCoordinator } from '@/sync/coordinator';
export { resolveConflict } from '@/sync/conflicts';
export { newOperationId } from '@/sync/ids';
export {
  MAX_OUTBOX_ATTEMPTS,
  SYNC_OP_KINDS,
  type ProgressionSyncPayload,
  type SessionSyncRecord,
  type SyncOp,
  type SyncOpKind,
  type SyncOpPayload,
} from '@/sync/ops';
export {
  enqueueChildCreate,
  enqueueChildDelete,
  enqueueProgressionSync,
  enqueueSessionAppend,
} from '@/sync/outboxWriters';
export { resetSqlDatabaseForTests, runMigrations, SCHEMA_VERSION } from '@/db';
