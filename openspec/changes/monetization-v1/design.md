# Design: monetization-v1

## Decision 1 — Premium is data-driven, not hardcoded in logic

`GameDefinition` and `CharacterDefinition` gain an optional `premium?: boolean`. Content (bundled or
the Stage 14 remote channel) decides what is purchasable; code only implements *whether* an item is
free/owned/locked. Schema stays v1 — the flag is optional and validated only when present
(`validate.ts` rejects non-boolean values). Seed content ships premium-free, so this stage delivers
the machinery, and a future content release can flip items premium without an app update.

## Decision 2 — Billing provider seam, disabled by default

A `BillingProvider` interface isolates everything native/billing behind three minimal verbs
(`loadEntitlements`, `getCatalog`, `purchase`, `restore`). The sole implementation this stage ships is
`DisabledBillingProvider`: `available: false`, empty catalog, `unavailable` results, no SDK, no
network, no cost. `createBillingProvider()` keys off `EXPO_PUBLIC_BILLING_ENABLED=true` (documented
in `.env.example`, default off) so a real Google Play Billing provider can plug in during a later,
credentials-gated release without touching consumers. This respects the cost guardrails and the
"no real billing without Play Console credentials" constraint.

## Decision 3 — Entitlements are parent-account state, transient in-store

`useBillingStore` holds `owned: string[]` (premium item ids owned by the parent account), `status`
(`loading | ready | unavailable`), and actions that all go through the provider seam. Entitlements
hydrate from `loadEntitlements` when the shop/play path mounts and are never stored per child
profile (minimal child data). Durable receipts remain on the provider side (Google Play) and are
out of scope until billing is enabled — this is documented in the README.

## Decision 4 — Pure access resolution and gating

`resolveAccess(itemId, owned)` → `owned | locked` (a two-element discriminated result). The play
route computes `locked = isPremiumGame(pack, gameId) && resolveAccess(gameId, owned) === 'locked'`:
locked routes render the `premium-lock` screen and the effect skips `startSession`; ownership
arriving in the store flips the route to a normal session automatically. The Play tab badges locked
premium games with a neutral "For parents" caption.

## Decision 5 — Parent shop inside the parent gate, confirm-to-buy

`parent-shop` mounts only within `ParentGate`. It renders honest states in QA: unavailable note,
empty pack, owned rows, locked rows. Purchase controls only appear when the provider is available
plus a parent confirmation step (`useState` confirm prompt) before invoking `purchase`, so a child
who reaches the parent area still cannot one-tap through to a transaction. Restore renders only when
the provider is available.

## Consequences

- **Positive**: zero new deps/SDKs/network/cost; honest QA behavior; full test coverage of the
  decision matrix; child data unchanged; content schema backward compatible; real billing added
  later behind the seam.
- **Negative**: no real purchases until Play Console products + credentialed release (by design);
  loyal only at parent-account level for now (per-account shared across sibling profiles).
- **Out of scope**: real `react-native-iap` wiring, offer pricing, receipt validation, promotions.