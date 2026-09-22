import { describe, expect, it } from '@jest/globals';

import { BundledContentProvider } from '@/data/providers/BundledContentProvider';

describe('BundledContentProvider', () => {
  const provider = new BundledContentProvider();

  it('reads the bundled pack synchronously (offline, no fetch)', () => {
    const pack = provider.getContentPack();
    expect(pack.meta.version).toBe('0.0.0');
    expect(pack.meta.locale).toBe('en');
    expect(pack.meta.packName).toBe('wondersprout-placeholder');
    expect(Array.isArray(pack.challenges)).toBe(true);
  });

  it('reports the snapshot version', () => {
    expect(provider.version).toBe('0.0.0');
  });
});
