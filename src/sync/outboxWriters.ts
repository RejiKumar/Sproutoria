import type { Repositories } from '@/db';
import type { ChildProfile } from '@/parents/types/profile';
import { newOperationId } from '@/sync/ids';
import type {
  ProgressionSyncPayload,
  SessionSyncRecord,
  SyncOp,
  SyncOpKind,
  SyncOpPayload,
} from '@/sync/ops';

function buildOp(
  parentUid: string,
  kind: SyncOpKind,
  entityId: string,
  payload: SyncOpPayload,
  createdAt: number,
): SyncOp {
  return {
    opId: newOperationId(),
    parentUid,
    kind,
    entityId,
    payload,
    createdAt,
  };
}

export async function enqueueChildCreate(
  repos: Repositories,
  parentUid: string,
  profile: ChildProfile,
  now = Date.now(),
): Promise<string> {
  return repos.sync.enqueueOp(
    buildOp(parentUid, 'child.upsert', profile.childId, { kind: 'child.upsert', profile }, now),
  );
}

export async function enqueueChildDelete(
  repos: Repositories,
  parentUid: string,
  childId: string,
  now = Date.now(),
): Promise<string> {
  return repos.sync.enqueueOp(
    buildOp(parentUid, 'child.delete', childId, { kind: 'child.delete', childId }, now),
  );
}

export async function enqueueProgressionSync(
  repos: Repositories,
  parentUid: string,
  childId: string,
  payload: ProgressionSyncPayload,
  now = Date.now(),
): Promise<string> {
  return repos.sync.enqueueOp(
    buildOp(parentUid, 'progression.sync', childId, { kind: 'progression.sync', payload }, now),
  );
}

export async function enqueueSessionAppend(
  repos: Repositories,
  parentUid: string,
  session: SessionSyncRecord,
  now = Date.now(),
): Promise<string> {
  return repos.sync.enqueueOp(
    buildOp(
      parentUid,
      'session.append',
      session.sessionId,
      { kind: 'session.append', session },
      now,
    ),
  );
}
