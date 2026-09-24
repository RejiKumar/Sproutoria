import { describe, expect, it } from '@jest/globals';

import { createBillingProvider, DisabledBillingProvider } from '@/billing/provider';

describe('createBillingProvider', () => {
  it('returns the disabled provider by default', () => {
    const provider = createBillingProvider();
    expect(provider).toBeInstanceOf(DisabledBillingProvider);
  });
});

describe('DisabledBillingProvider', () => {
  const provider = new DisabledBillingProvider();

  it('reports itself unavailable', () => {
    expect(provider.available).toBe(false);
  });

  it('loads no entitlements', async () => {
    await expect(provider.loadEntitlements()).resolves.toEqual([]);
  });

  it('returns an empty catalog for any items', async () => {
    await expect(
      provider.getCatalog([{ id: 'game-1', kind: 'game', name: 'Counting' }]),
    ).resolves.toEqual([]);
  });

  it('resolves purchases to the unavailable result', async () => {
    await expect(
      provider.purchase({ itemId: 'game-1', priceLabel: '$2.99', currency: 'USD' }),
    ).resolves.toEqual({ ok: false, code: 'unavailable', message: expect.any(String) });
  });

  it('restores nothing', async () => {
    await expect(provider.restore()).resolves.toEqual([]);
  });
});
