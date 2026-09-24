import type { PremiumItem } from '@/billing/catalog';

export interface BillingOffer {
  itemId: string;
  priceLabel: string;
  currency: string;
}

export type BillingResult =
  | { ok: true; itemId: string }
  | {
      ok: false;
      code: 'unavailable' | 'cancelled' | 'failed';
      message: string;
    };

export interface BillingProvider {
  readonly available: boolean;
  loadEntitlements(): Promise<string[]>;
  getCatalog(items: PremiumItem[]): Promise<BillingOffer[]>;
  purchase(offer: BillingOffer): Promise<BillingResult>;
  restore(): Promise<string[]>;
}

export class DisabledBillingProvider implements BillingProvider {
  readonly available = false;

  async loadEntitlements(): Promise<string[]> {
    return [];
  }

  async getCatalog(_items: PremiumItem[]): Promise<BillingOffer[]> {
    return [];
  }

  async purchase(_offer: BillingOffer): Promise<BillingResult> {
    return {
      ok: false,
      code: 'unavailable',
      message: 'Purchases are not available in this build.',
    };
  }

  async restore(): Promise<string[]> {
    return [];
  }
}

export function createBillingProvider(): BillingProvider {
  if (process.env.EXPO_PUBLIC_BILLING_ENABLED === 'true') {
    // Real Google Play Billing requires Play Console products + credentialed releases.
    // It is added behind this seam in a later, credentials-gated release.
  }
  return new DisabledBillingProvider();
}
