# Proposal: monetization-v1

## Why

WonderSprout has no product boundary: every game and character is free and undifferentiated, and
there is no revenue path despite the roadmap calling for monetization. Children could one day be
exposed to purchase surfaces, which the foundation forbids ("parent gate for purchases"). This stage
lays the monetization foundation that keeps purchases **parent-only** and the architecture
cost-controlled: a data-driven `premium` flag on content, a payment-provider seam that is inert in
QA (no Play Console credentials, no new SDK, no network), a deterministic entitlement/access model,
and premium gating that keeps locked content out of the child's play path with a parent-visible shop.

## What Changes

- **Data-driven premium content**: optional `premium?: boolean` on games and characters in the
  content model (schema stays v1; existing packs stay valid). `premiumItems(pack)` surfaces what is
  purchasable. Seed content ships premium-free; the machinery is ready for a paid content release.
- **Parent-only billing seam** (`src/billing/provider.ts`): a `BillingProvider` interface
  (`loadEntitlements`, `getCatalog`, `purchase`, `restore`). The only implementation is
  `DisabledBillingProvider`: `available: false`, empty catalog, purchases/restores resolve to the
  `unavailable` result — zero SDK, zero network, zero cost. `createBillingProvider()` honours
  `EXPO_PUBLIC_BILLING_ENABLED` (documented, default false) so the real Google Play Billing provider
  can be added behind the seam in a later, credentials-gated release.
- **Entitlement state** (`src/billing/`): a transient zustand store of owned premium item ids seeded
  from the provider on mount, plus `resolveAccess(itemId, ownedIds)` → `locked | owned`. Purchases
  are parent-account-level; no child profile data is stored (minimal child data). Durable receipts
  stay on the provider side (Google Play), documented.
- **Premium gating**: the play route refuses to start a session for a premium game the account does
  not own (`premium-lock` screen), and the Play tab badges such games ("For parents").
  `app/play/[gameId]` unlocks automatically once the entitlement hydrates.
- **Parent shop** (`src/components/parent-shop.tsx`): a read-mostly section inside the parent gate
  listing premium items and their state; shows "Purchases aren't available in this build yet." in QA,
  owns/locked rows, and a Restore action only when the provider is available. A parent must confirm
  before any purchase action, so children can never initiate a purchase.

## Capabilities

### New Capabilities

- `premium-gating`: Optional `premium` content flags with validation, the catalog helpers
  (`premiumItems`, `isPremiumGame`), the billing provider seam + disabled default, entitlement
  store with pure access resolution, parent-gated shop with confirm-to-buy, and child-facing play
  blocks/badges for locked premium games.

### Modified Capabilities

- None. Main specs directory (`openspec/specs/`) is still empty; this change carries delta specs.

## Impact

- **New source**: `src/billing/` (provider, store, catalog, entitlements + tests),
  `src/components/parent-shop.tsx` (+ test).
- **Modified source**: `src/data/model/content.ts` + `validate.ts` (optional `premium`),
  `app/parent.tsx` (mount shop), `app/play/[gameId].tsx` + `app/(tabs)/play.tsx` (gate/badge),
  `.env.example` (`EXPO_PUBLIC_BILLING_ENABLED`), `README.md`.
- **APIs**: `useContentPack`, `GameScreen`, progression, and sync untouched; no route changes.
- **Dependencies**: none added (no billing SDK without Play Console credentials).
- **Tests**: catalog, entitlements, provider, store (fake provider), parent-shop component,
  play-route premium lock, play-tab badge.
- **Out of scope (later stages)**: notifications (17), analytics SDKs (18), performance/security
  hardening (19), accessibility polish (20), release (21).

## Dependencies

05-content-model-v1 (the pack definition this stage annotates), 10-child-profile-v1 (parent gate /
parent area placement), 15-adaptive-learning-v1 (play route session wiring this stage extends).