## Acceptance Evidence — monetization-v1

Cross-check of every scenario in the `premium-gating` spec against the implemented code, plus gate
results.

### `premium-gating` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Content-declared premium items — optional `premium?: boolean` on games + characters, `premiumItems(pack)` lists them | `src/data/model/content.ts` adds `premium?: boolean` to `GameDefinition` + `CharacterDefinition` (schema stays v1 → no migration). `src/billing/catalog.ts` exposes `premiumItems(pack)` → `{ id, kind: 'game'\|'character', name }` in pack order and `isPremiumGame(pack, gameId)`. Test: `src/billing/__tests__/catalog.test.ts` (`lists premium games and characters in pack order`, `returns an empty list for premium-free packs`, `is true only for games with the premium flag`). |
| — malformed premium flag rejected | `validate.ts` accepts `premium` only when boolean; rejects otherwise on `games.<id>.premium` / `characters.<id>.premium`. Tests: `src/data/model/__tests__/validate.test.ts` (`accepts boolean premium flags on games and characters`, `rejects a non-boolean premium flag on a game`, `rejects a non-boolean premium flag on a character`). |
| Parent-only purchase surface — `BillingProvider`, default `DisabledBillingProvider` (available false, empty catalog, unavailable results, no network/SDK) | `src/billing/provider.ts`: interface + `DisabledBillingProvider` + `createBillingProvider()` (returns the disabled provider regardless of `EXPO_PUBLIC_BILLING_ENABLED` for now — a documented seam for credentialed release). Test: `src/billing/__tests__/provider.test.ts` (`returns the disabled provider by default`, `reports itself unavailable`, `loads no entitlements`, `returns an empty catalog for any items`, `resolves purchases to the unavailable result`, `restores nothing`). |
| — purchases only inside the parent gate + explicit confirm | `src/components/parent-shop.tsx` (mounted in `app/parent.tsx` inside the parent gate) has the only purchase entry points; every purchase is a confirm-to-buy step. Test: `requires a parent confirmation before a purchase completes` (Unlock → confirm → Owned). Children never see `parent.tsx`. |
| Entitlement state — `useBillingStore` {owned, status, actions}, seeded at mount; `resolveAccess` pure; parent-account-scoped, never per child | `src/billing/store.ts` + `src/billing/entitlements.ts`. `initialize(items)` runs once (guarded), hydrates owned + catalog, status `ready` or falls back to `unavailable` on provider failure. Nothing is written to any child profile (see `5.3`, zero storage writes). Tests: `src/billing/__tests__/store.test.ts` (unavailable-with-disabled, hydration, provider-throw fallback, no-re-initialize, purchase success, purchase disabled, restore) and `entitlements.test.ts` (`returns owned when the id is in the owned set`, `returns locked when the id is absent`, `is true only for owned ids`). |
| Child-facing gating — locked premium game shows `premium-lock`, starts no session, starts after entitlement arrives; Play tab badges unowned premium games | `app/play/[gameId].tsx` renders `premium-lock` when the game is premium and `resolveAccess(..., owned) === 'locked'`; `startSession` is guarded to owned games only and fires once ownership hydrates. `app/(tabs)/play.tsx` renders the "For parents" badge (`testID="premium-badge"`) on unowned premium cards. Tests: `src/app-tests/__tests__/play-route.test.tsx` (`locks a premium game the account does not own and starts no session`), `play-tab.test.tsx` (`badges a premium game that is not owned`). |
| Parent shop with honest states — unavailable note when the provider is unavailable, "Restore purchases" only when available, owned state per item | `parent-shop.tsx` (`testID="parent-shop"`) renders "Purchases aren't available in this build yet." when unavailable with zero purchase/restore controls; restore + Unlock/Confirm controls appear only when `available`; owned rows show the owned state. Tests: `src/components/__tests__/parent-shop.test.tsx` (`shows the unavailable note when billing is disabled`, `shows the empty state for a premium-free pack`, `marks owned and locked items in the catalog`, `shows locked items with a parent unlock entry point`, `offers restore only when the provider is available`). |

### Design constraints honoured

- No new runtime dependencies, services, or network calls — the disabled provider is a pure in-memory
  stub; `createBillingProvider()` stays a no-op seam until real Play Billing credentials exist at
  release time.
- Firebase stays inert; the billing domain (`src/billing/`) is self-contained and only consumes
  content-published data (`src/data`).
- Entitlements are held in a transient zustand store at parent-account level; no per-child writes.

### Gates

| Gate | Result |
| ---- | ------ |
| `npm run typecheck` | pass |
| `npm run lint` | pass (0 problems) |
| `npm run format:check` | pass |
| `npm test` | 70 suites / 398 tests pass |
| `npx expo-doctor` | 21/21 checks pass |
| `npm run validate:env -- qa` | OK (label=qa) |
| `npx openspec validate monetization-v1 --type change` | pass |
| New runtime deps / services | none |
| Cost guardrails | unchanged — Spark free tier, no paid services, no analytics of purchases, no network during startup |
| Domain layering | `src/billing/*` is a facade for play-billing concerns; UI code never touches a provider directly; content reads still go through the `@/data` facade