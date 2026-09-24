import { describe, expect, it } from '@jest/globals';

import { resolveConflict } from '@/sync/conflicts';
import { MAX_OUTBOX_ATTEMPTS } from '@/sync/ops';

describe('resolveConflict', () => {
  it('retries progression.sync on transient errors below the ceiling', () => {
    expect(
      resolveConflict({
        kind: 'progression.sync',
        attempts: 0,
        error: { code: 'firestore/unavailable' },
      }),
    ).toBe('retry');
  });

  it('retries session.append on transient errors below the ceiling', () => {
    expect(
      resolveConflict({ kind: 'session.append', attempts: 1, error: new Error('network down') }),
    ).toBe('retry');
  });

  it('retries child.delete even for conflict errors (delete of a removed doc converges)', () => {
    expect(
      resolveConflict({
        kind: 'child.delete',
        attempts: 0,
        error: { code: 'firestore/aborted' },
      }),
    ).toBe('retry');
  });

  it('drops child.upsert on a server-side conflict (cloud is authoritative for slots)', () => {
    expect(
      resolveConflict({
        kind: 'child.upsert',
        attempts: 1,
        error: { code: 'firestore/permission-denied' },
      }),
    ).toBe('drop');
  });

  it('does not drop child.upsert on an offline-style error', () => {
    expect(
      resolveConflict({
        kind: 'child.upsert',
        attempts: 1,
        error: { code: 'firestore/unavailable' },
      }),
    ).toBe('retry');
  });

  it('drops any op once attempts reach the ceiling to keep the outbox bounded', () => {
    for (const kind of [
      'child.upsert',
      'child.delete',
      'progression.sync',
      'session.append',
    ] as const) {
      expect(resolveConflict({ kind, attempts: MAX_OUTBOX_ATTEMPTS })).toBe('drop');
    }
  });

  it('retries an unknown error', () => {
    expect(resolveConflict({ kind: 'child.upsert', attempts: 2, error: new Error('boom') })).toBe(
      'retry',
    );
  });
});
