## Stage 16: monetization-v1

## 1. Content model

- [x] 1.1 `premium?: boolean` on `GameDefinition` + `CharacterDefinition`
- [x] 1.2 `validate.ts`: optional `premium` accepted when boolean, rejected otherwise (games,
  characters)
- [x] 1.3 `src/billing/catalog.ts`: `premiumItems(pack)` → `PremiumItem[]`, `isPremiumGame(pack,
  gameId)`; `src/billing/index.ts` barrel

## 2. Billing seam + entitlement store

- [x] 2.1 `src/billing/provider.ts`: `BillingProvider` interface, `BillingOffer`, `BillingResult`;
  `DisabledBillingProvider` (available false, empty catalog, unavailable results);
  `createBillingProvider()` keys off `EXPO_PUBLIC_BILLING_ENABLED`
- [x] 2.2 `src/billing/entitlements.ts`: `resolveAccess(itemId, owned)` → `'owned' | 'locked'`,
  `isEntitled(itemId, owned)`
- [x] 2.3 `src/billing/store.ts`: `useBillingStore` { `owned`, `status`, `initialize`, `restore`,
  `purchase` } backed by the provider

## 3. UI wiring

- [x] 3.1 `app/parent.tsx`: mount `parent-shop` inside the parent gate
- [x] 3.2 `src/components/parent-shop.tsx`: premium catalog rows with owned/locked state,
  unavailable note ("Purchases aren't available in this build yet."), restore only when available,
  confirm-to-buy prompt (`testID="parent-shop"`)
- [x] 3.3 `app/play/[gameId].tsx`: locked premium game → `premium-lock` screen; no session start
  while locked; unlock on ownership hydrate
- [x] 3.4 `app/(tabs)/play.tsx`: locked premium games badge ("For parents", `premium-badge`)

## 4. Tests

- [x] 4.1 `src/billing/__tests__/catalog.test.ts`, `entitlements.test.ts`, `provider.test.ts`
- [x] 4.2 `src/billing/__tests__/store.test.ts` with a fake provider (hydrate/restore/purchase)
- [x] 4.3 `src/components/__tests__/parent-shop.test.tsx` (unavailable, empty, owned, locked,
  restore hidden)
- [x] 4.4 play-route premium lock test (no `startSession`) + play-tab badge test

## 5. Gates + evidence

- [x] 5.1 `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npx expo-doctor`,
  `npm run validate:env -- qa` — all green
- [x] 5.2 `npx openspec validate monetization-v1 --type change` passes; `acceptance-evidence.md`
  cross-checks every spec scenario
- [x] 5.3 No new runtime deps/services; no network; no child data stored; `.env.example` documents
  `EXPO_PUBLIC_BILLING_ENABLED`

## 6. Acceptance

- [x] 6.1 Confirm by test: premium catalog, disabled provider default, unavailable results,
  ownership resolution, lock screen with no session, badge, shop states
- [x] 6.2 Confirm git status contains only Stage 16 changes on `qa`; `prod` untouched