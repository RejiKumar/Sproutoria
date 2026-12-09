import { describe, expect, it } from '@jest/globals';

import { contentChecksum, stableStringify } from '@/content/hash';

describe('stableStringify', () => {
  it('ignores insignificant key ordering', () => {
    const a = { z: 1, a: 2, m: { y: 3, b: 4 } };
    const b = { m: { b: 4, y: 3 }, a: 2, z: 1 };
    expect(stableStringify(a)).toBe(stableStringify(b));
  });

  it('keeps array order meaningful', () => {
    expect(stableStringify([1, 2])).not.toBe(stableStringify([2, 1]));
  });
});

describe('contentChecksum', () => {
  it('produces a stable fingerprint for identical content', () => {
    const a = { packName: 'x', items: [{ id: '1', name: 'n' }] };
    const b = { items: [{ name: 'n', id: '1' }], packName: 'x' };
    expect(contentChecksum(a)).toBe(contentChecksum(b));
  });

  it('changes when content changes', () => {
    const base = { items: [{ id: '1', name: 'n' }] };
    const changed = { items: [{ id: '1', name: 'n2' }] };
    expect(contentChecksum(base)).not.toBe(contentChecksum(changed));
  });

  it('emits a stable prefixed hex fingerprint', () => {
    expect(contentChecksum({ a: 1 })).toMatch(/^sha-fnv1a:[0-9a-f]{8}$/);
  });
});
