import { describe, expect, it } from '@jest/globals';

import { backoffDelay } from '@/sync/backoff';

describe('backoffDelay', () => {
  it('uses the default base and cap', () => {
    expect(backoffDelay(1)).toBe(250);
    expect(backoffDelay(2)).toBe(500);
    expect(backoffDelay(3)).toBe(1000);
  });

  it('grows monotonically and respects the cap', () => {
    const delays = Array.from({ length: 12 }, (_, i) =>
      backoffDelay(i + 1, { baseMs: 100, capMs: 4000 }),
    );
    for (let i = 1; i < delays.length; i += 1) {
      expect(delays[i]).toBeGreaterThanOrEqual(delays[i - 1]);
    }
    expect(Math.max(...delays)).toBe(4000);
  });

  it('saturates at a huge attempt count without overflow', () => {
    expect(backoffDelay(100, { baseMs: 1000, capMs: 8000 })).toBe(8000);
    expect(Number.isFinite(backoffDelay(100))).toBe(true);
  });

  it('is deterministic across runs', () => {
    const a = backoffDelay(5, { baseMs: 250, capMs: 8000 });
    const b = backoffDelay(5, { baseMs: 250, capMs: 8000 });
    expect(a).toBe(b);
    expect(a).toBe(4000);
  });

  it('handles degenerate inputs', () => {
    expect(backoffDelay(0)).toBe(0);
    expect(backoffDelay(-1)).toBe(0);
    expect(backoffDelay(1, { baseMs: 0 })).toBe(0);
  });
});
