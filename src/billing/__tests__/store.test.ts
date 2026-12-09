import { afterEach, describe, expect, it, jest } from '@jest/globals';

import type { PremiumItem } from '@/billing/catalog';
import type { BillingOffer, BillingProvider, BillingResult } from '@/billing/provider';
import { DisabledBillingProvider } from '@/billing/provider';
import { setBillingProviderForTesting, useBillingStore } from '@/billing/store';

const ITEMS: PremiumItem[] = [{ id: 'game-1', kind: 'game', name: 'Counting' }];
const OFFER: BillingOffer = { itemId: 'game-1', priceLabel: '$2.99', currency: 'USD' };

class FakeProvider implements BillingProvider {
  available = true;
  entitlements: string[] = [];
  catalog: BillingOffer[] = [];
  purchaseResult: BillingResult = { ok: true, itemId: OFFER.itemId };

  async loadEntitlements(): Promise<string[]> {
    return this.entitlements;
  }

  async getCatalog(items: PremiumItem[]): Promise<BillingOffer[]> {
    this.catalog = items.map((item) => ({ itemId: item.id, priceLabel: '$2.99', currency: 'USD' }));
    return this.catalog;
  }

  async purchase(_offer: BillingOffer): Promise<BillingResult> {
    return this.purchaseResult;
  }

  async restore(): Promise<string[]> {
    return this.entitlements;
  }
}

function resetStore() {
  useBillingStore.setState({ owned: [], catalog: [], status: 'loading' });
}

describe('useBillingStore', () => {
  afterEach(() => {
    setBillingProviderForTesting(null);
    resetStore();
  });

  it('goes unavailable with the disabled provider and no owned items', async () => {
    setBillingProviderForTesting(new DisabledBillingProvider());
    await useBillingStore.getState().initialize(ITEMS);
    expect(useBillingStore.getState().status).toBe('unavailable');
    expect(useBillingStore.getState().owned).toEqual([]);
  });

  it('hydrates entitlements and catalog from an available provider', async () => {
    const provider = new FakeProvider();
    provider.entitlements = ['game-1'];
    setBillingProviderForTesting(provider);
    await useBillingStore.getState().initialize(ITEMS);
    expect(useBillingStore.getState().status).toBe('ready');
    expect(useBillingStore.getState().owned).toEqual(['game-1']);
    expect(useBillingStore.getState().catalog).toEqual([OFFER]);
  });

  it('falls back to unavailable when the provider throws', async () => {
    const provider = new FakeProvider();
    provider.loadEntitlements = () => Promise.reject(new Error('billing down'));
    setBillingProviderForTesting(provider);
    await useBillingStore.getState().initialize(ITEMS);
    expect(useBillingStore.getState().status).toBe('unavailable');
    expect(useBillingStore.getState().owned).toEqual([]);
  });

  it('does not re-initialize once a decision is made', async () => {
    const provider = new FakeProvider();
    setBillingProviderForTesting(provider);
    await useBillingStore.getState().initialize(ITEMS);
    const loadSpy = jest.spyOn(provider, 'loadEntitlements');
    await useBillingStore.getState().initialize(ITEMS);
    expect(loadSpy).not.toHaveBeenCalled();
  });

  it('purchase adds the item to owned on success', async () => {
    const provider = new FakeProvider();
    setBillingProviderForTesting(provider);
    await useBillingStore.getState().initialize(ITEMS);
    const result = await useBillingStore.getState().purchase(OFFER);
    expect(result).toEqual({ ok: true, itemId: 'game-1' });
    expect(useBillingStore.getState().owned).toEqual(['game-1']);
  });

  it('purchase returns unavailable when the provider is disabled', async () => {
    setBillingProviderForTesting(new DisabledBillingProvider());
    const result = await useBillingStore.getState().purchase(OFFER);
    expect(result).toEqual({ ok: false, code: 'unavailable', message: expect.any(String) });
    expect(useBillingStore.getState().owned).toEqual([]);
  });

  it('restore replaces owned from the provider', async () => {
    const provider = new FakeProvider();
    provider.entitlements = ['char-2'];
    setBillingProviderForTesting(provider);
    await useBillingStore.getState().initialize(ITEMS);
    provider.entitlements = ['game-1'];
    await useBillingStore.getState().restore();
    expect(useBillingStore.getState().owned).toEqual(['game-1']);
  });
});
