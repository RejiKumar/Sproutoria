import { create } from 'zustand';

import type { Repositories } from '@/db';
import type { OutboxRow } from '@/db/repositories/syncRepository';
import { reportConnectivityFailure, reportConnectivitySuccess } from '@/parents/connectivity';
import { backoffDelay } from '@/sync/backoff';
import type { CloudWriteGateway } from '@/sync/cloudGateway';
import { resolveConflict } from '@/sync/conflicts';
import { MAX_OUTBOX_ATTEMPTS, type SyncOpPayload, type SyncRunResult } from '@/sync/ops';

export interface SyncConflictInfo {
  kind: string;
  entityId: string;
  message: string;
  at: number;
}

interface SyncStatusState {
  syncing: boolean;
  lastSyncedAt: number | null;
  lastError: string | null;
  lastConflict: SyncConflictInfo | null;
  pendingCount: number;
}

const useSyncStatusStore = create<SyncStatusState>()(() => ({
  syncing: false,
  lastSyncedAt: null,
  lastError: null,
  lastConflict: null,
  pendingCount: 0,
}));

export function useSyncStatus(): SyncStatusState {
  return useSyncStatusStore();
}

export interface SyncCoordinator {
  requestSync(): void;
  syncNow(): Promise<SyncRunResult>;
  pullNow(parentUid: string): Promise<void>;
}

function parsePayload(json: string): SyncOpPayload | null {
  try {
    return JSON.parse(json) as SyncOpPayload;
  } catch {
    return null;
  }
}

async function pause(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

export interface SyncCoordinatorOptions {
  backoffDelay?: (attempt: number) => number;
  now?: () => number;
}

export function createSyncCoordinator(
  repos: Repositories,
  gateway: CloudWriteGateway,
  options: SyncCoordinatorOptions = {},
): SyncCoordinator {
  let running = false;
  let queued = false;
  const retryGate = new Map<string, number>();
  const retryDelay = options.backoffDelay ?? ((attempt: number) => backoffDelay(attempt, {}));
  const now = options.now ?? (() => Date.now());

  function pruneRetryGate(): void {
    const current = now();
    for (const [opId, after] of retryGate) {
      if (after <= current) {
        retryGate.delete(opId);
      }
    }
  }

  async function drain(op: OutboxRow, at: number): Promise<'synced' | 'retry' | 'dropped'> {
    // A previous run left this op inside its backoff window: skip it without a
    // network attempt or attempt-count bump (spaces retries deterministically).
    const gatedAfter = retryGate.get(op.opId);
    if (gatedAfter !== undefined) {
      if (gatedAfter > now()) {
        return 'retry';
      }
      retryGate.delete(op.opId);
    }
    // Ceiling reached on a previous run: give up before making another network
    // attempt so the outbox stays bounded (drop is a no-op for idempotent ops).
    if (op.attempts >= MAX_OUTBOX_ATTEMPTS) {
      await repos.sync.dropOp(op.opId);
      return 'dropped';
    }
    const payload = parsePayload(op.payloadJson);
    if (!payload) {
      await repos.sync.dropOp(op.opId);
      return 'dropped';
    }
    try {
      if (payload.kind === 'child.upsert') {
        await gateway.upsertChild(op.parentUid, payload.profile);
      } else if (payload.kind === 'child.delete') {
        await gateway.deleteChild(op.parentUid, payload.childId);
      } else if (payload.kind === 'progression.sync') {
        await gateway.syncProgression(op.parentUid, op.entityId, payload.payload);
      } else if (payload.kind === 'session.append') {
        await gateway.appendSession(op.parentUid, payload.session);
      }
      await repos.sync.markDone(op.opId, at);
      return 'synced';
    } catch (error) {
      const resolution = resolveConflict({
        kind: op.kind,
        attempts: op.attempts,
        error,
      });
      if (resolution === 'drop') {
        await repos.sync.dropOp(op.opId);
        const message = error instanceof Error ? error.message : String(error);
        await repos.sync.setSyncMeta('lastConflict', {
          kind: op.kind,
          entityId: op.entityId,
          message,
          at,
        });
        useSyncStatusStore.setState({
          lastConflict: { kind: op.kind, entityId: op.entityId, message, at },
        });
        return 'dropped';
      }
      await repos.sync.bumpAttempts(op.opId, op.attempts + 1, at);
      retryGate.set(op.opId, now() + retryDelay(op.attempts + 1));
      reportConnectivityFailure(error);
      return 'retry';
    }
  }

  async function syncNow(): Promise<SyncRunResult> {
    if (running) {
      queued = true;
      return { synced: 0, retried: 0, dropped: 0 };
    }
    running = true;
    useSyncStatusStore.setState({ syncing: true });
    let synced = 0;
    let retried = 0;
    let dropped = 0;
    try {
      const at = Date.now();
      pruneRetryGate();
      const ops = await repos.sync.listPending();
      for (const op of ops) {
        // Yield between drains so a large backlog never blocks gameplay.
        await pause();
        const outcome = await drain(op, at);
        if (outcome === 'synced') {
          synced += 1;
        } else if (outcome === 'dropped') {
          dropped += 1;
        } else {
          retried += 1;
        }
      }
      if (synced > 0 || dropped > 0) {
        reportConnectivitySuccess();
        useSyncStatusStore.setState({ lastSyncedAt: at, lastError: null });
      }
      useSyncStatusStore.setState({ pendingCount: await repos.sync.countPending() });
      return { synced, retried, dropped };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      reportConnectivityFailure(error);
      useSyncStatusStore.setState({ lastError: message });
      return { synced, retried, dropped };
    } finally {
      running = false;
      useSyncStatusStore.setState({ syncing: false });
      if (queued) {
        queued = false;
        void syncNow().catch(() => undefined);
      }
    }
  }

  function requestSync(): void {
    if (running) {
      queued = true;
      return;
    }
    void syncNow().catch(() => undefined);
  }

  async function pullNow(parentUid: string): Promise<void> {
    try {
      const remote = await gateway.pullChildren(parentUid);
      for (const profile of remote) {
        await repos.children.upsert(profile, parentUid);
      }
      reportConnectivitySuccess();
    } catch (error) {
      reportConnectivityFailure(error);
      const message = error instanceof Error ? error.message : String(error);
      useSyncStatusStore.setState({ lastError: message });
    }
  }

  return {
    requestSync,
    syncNow,
    pullNow,
  };
}
