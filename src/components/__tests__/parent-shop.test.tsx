import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';

import type { PremiumItem } from '@/billing/catalog';
import type { BillingOffer, BillingProvider, BillingResult } from '@/billing/provider';
import { setBillingProviderForTesting, useBillingStore } from '@/billing/store';
import { ParentShop } from '@/components/parent-shop';

const mockUseContentPack = jest.fn();

jest.mock('@/data', () => ({
  useContentPack: () => mockUseContentPack(),
}));

class FakeProvider implements BillingProvider {
  available = true;
  entitlements: string[] = [];

  async loadEntitlements(): Promise<string[]> {
    return this.entitlements;
  }

  async getCatalog(items: PremiumItem[]): Promise<BillingOffer[]> {
    return items.map((item) => ({ itemId: item.id, priceLabel: '$2.99', currency: 'USD' }));
  }

  async purchase(_offer: BillingOffer): Promise<BillingResult> {
    return { ok: true, itemId: _offer.itemId };
  }

  async restore(): Promise<string[]> {
    return this.entitlements;
  }
}

const pack = {
  meta: { schemaVersion: 1, version: '0.0.0', packName: 'p', locale: 'en' },
  skills: [],
  worlds: [],
  games: [{ id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [], premium: true }],
  levels: [],
  questions: [],
  rewards: [],
  characters: [],
  items: [],
  achievements: [],
  assets: [],
};

function packWithGames(games: unknown[]) {
  return { ...pack, games };
}

function prepack(): void {
  mockUseContentPack.mockReturnValue({
    isPending: false,
    isError: false,
    error: null,
    data: pack,
    refetch: jest.fn(),
  });
}

describe('ParentShop', () => {
  beforeEach(() => {
    useBillingStore.setState({ owned: [], catalog: [], status: 'loading' });
  });

  afterEach(() => {
    setBillingProviderForTesting(null);
    jest.clearAllMocks();
  });

  it('shows the unavailable note when billing is disabled', async () => {
    prepack();
    await render(<ParentShop />);
    expect(await screen.findByText("Purchases aren't available in this build yet.")).toBeTruthy();
    expect(screen.queryByText('Unlock')).toBeNull();
    expect(screen.queryByText('Restore purchases')).toBeNull();
  });

  it('shows the empty state for a premium-free pack', async () => {
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: packWithGames([
        { id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] },
      ]),
      refetch: jest.fn(),
    });
    setBillingProviderForTesting(new FakeProvider());
    await render(<ParentShop />);
    expect(await screen.findByText('No premium extras in this pack yet.')).toBeTruthy();
  });

  it('marks owned and locked items in the catalog', async () => {
    const provider = new FakeProvider();
    provider.entitlements = ['game-1'];
    setBillingProviderForTesting(provider);
    prepack();
    await render(<ParentShop />);
    expect(await screen.findByText('Owned')).toBeTruthy();
    expect(screen.queryByText('Unlock')).toBeNull();
  });

  it('shows locked items with a parent unlock entry point', async () => {
    setBillingProviderForTesting(new FakeProvider());
    prepack();
    await render(<ParentShop />);
    expect(await screen.findByText('Locked · available to parents')).toBeTruthy();
    expect(screen.getByText('Unlock')).toBeTruthy();
  });

  it('requires a parent confirmation before a purchase completes', async () => {
    setBillingProviderForTesting(new FakeProvider());
    prepack();
    const user = userEvent.setup();
    await render(<ParentShop />);
    await user.press(await screen.findByText('Unlock'));
    expect(screen.getByText('Confirm purchase of Counting?')).toBeTruthy();
    await user.press(screen.getByText('Confirm'));
    expect(await screen.findByText('Owned')).toBeTruthy();
    expect(screen.queryByText('Unlock')).toBeNull();
  });

  it('offers restore only when the provider is available', async () => {
    setBillingProviderForTesting(new FakeProvider());
    mockUseContentPack.mockReturnValue({
      isPending: false,
      isError: false,
      error: null,
      data: packWithGames([
        { id: 'game-1', kind: 'monster-count', name: 'Counting', skillIds: [] },
      ]),
      refetch: jest.fn(),
    });
    await render(<ParentShop />);
    expect(await screen.findByText('Restore purchases')).toBeTruthy();
    expect(screen.queryByText("Purchases aren't available in this build yet.")).toBeNull();
  });
});
