import { create } from 'zustand';

import type { PremiumItem } from '@/billing/catalog';
import {
  createBillingProvider,
  type BillingOffer,
  type BillingProvider,
  type BillingResult,
} from '@/billing/provider';

export type BillingStatus = 'loading' | 'ready' | 'unavailable';

export interface BillingStore {
  owned: string[];
  catalog: BillingOffer[];
  status: BillingStatus;
  initialize: (items: PremiumItem[]) => Promise<void>;
  restore: () => Promise<string[]>;
  purchase: (offer: BillingOffer) => Promise<BillingResult>;
}

let provider: BillingProvider | null = null;

function billingProvider(): BillingProvider {
  provider ??= createBillingProvider();
  return provider;
}

export function setBillingProviderForTesting(next: BillingProvider | null): void {
  provider = next;
}

export const useBillingStore = create<BillingStore>()((set) => ({
  owned: [],
  catalog: [],
  status: 'loading',

  initialize: async (items) => {
    const current = useBillingStore.getState();
    if (current.status !== 'loading') {
      return;
    }
    const active = billingProvider();
    if (!active.available) {
      set({ owned: [], catalog: [], status: 'unavailable' });
      return;
    }
    try {
      const [owned, catalog] = await Promise.all([
        active.loadEntitlements(),
        active.getCatalog(items),
      ]);
      set({ owned, catalog, status: 'ready' });
    } catch {
      set({ owned: [], catalog: [], status: 'unavailable' });
    }
  },

  restore: async () => {
    const active = billingProvider();
    if (!active.available) {
      return [];
    }
    const owned = await active.restore();
    set({ owned });
    return owned;
  },

  purchase: async (offer) => {
    const active = billingProvider();
    if (!active.available) {
      return {
        ok: false,
        code: 'unavailable',
        message: 'Purchases are not available in this build.',
      };
    }
    const result = await active.purchase(offer);
    if (result.ok) {
      set((state: BillingStore) => ({ owned: [...state.owned, result.itemId] }));
    }
    return result;
  },
}));
