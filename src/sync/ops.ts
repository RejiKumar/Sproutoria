import type { ChildProfile } from '@/parents/types/profile';
import type { ProgressionState } from '@/progression/types';

export const SYNC_OP_KINDS = [
  'child.upsert',
  'child.delete',
  'progression.sync',
  'session.append',
] as const;

export type SyncOpKind = (typeof SYNC_OP_KINDS)[number];

export interface ProgressionSyncPayload {
  revision: number;
  state: ProgressionState;
}

export interface SessionSyncRecord {
  sessionId: string;
  childId: string;
  gameId: string;
  gameName: string;
  stars: number;
  xp: number;
  completedAt: number;
}

export type SyncOpPayload =
  | { kind: 'child.upsert'; profile: ChildProfile }
  | { kind: 'child.delete'; childId: string }
  | { kind: 'progression.sync'; payload: ProgressionSyncPayload }
  | { kind: 'session.append'; session: SessionSyncRecord };

export interface SyncOp {
  opId: string;
  parentUid: string;
  kind: SyncOpKind;
  entityId: string;
  payload: SyncOpPayload;
  createdAt: number;
}

export const MAX_OUTBOX_ATTEMPTS = 5;

export interface SyncRunResult {
  synced: number;
  retried: number;
  dropped: number;
}
