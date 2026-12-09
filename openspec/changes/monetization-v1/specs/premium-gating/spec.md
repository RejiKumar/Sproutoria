## Purpose

Parent-only monetization: content can declare premium items, an entitlement model resolves whether
the parent account owns them, a payment provider seam keeps purchases inert until real Play Billing
credentials exist, and child-facing play paths are gated so children can never reach locked premium
content or initiate purchases. No new paid services, no analytics of purchases, no child personal
data.

## ADDED Requirements

### Requirement: Content-declared premium items
The content model SHALL allow games and characters to declare `premium?: boolean`, the validator
SHALL accept the optional flag when it is a boolean and reject non-boolean values, and a
`premiumItems(pack)` helper SHALL list every premium item (`{ id, kind: 'game'|'character', name }`)
in pack order. A pack with no premium items SHALL yield an empty list.

#### Scenario: A premium game is listed as a premium item
- **WHEN** the pack contains a game with `premium: true`
- **THEN** `premiumItems` includes it with kind `game`
- **AND** the validator continues to accept the pack (optional field, schema v1)

#### Scenario: Non-premium and premium-free packs
- **WHEN** a game declares `premium: false` or nothing
- **THEN** it is never listed as a premium item
- **AND** a pack with no `premium: true` entries yields an empty premium list

#### Scenario: A malformed premium flag is rejected
- **WHEN** a game declares `premium: "yes"`
- **THEN** validation fails on `games.<id>.premium`

### Requirement: Parent-only purchase surface
A `BillingProvider` interface SHALL define `loadEntitlements`, `getCatalog`, `purchase`, and
`restore`. The default `DisabledBillingProvider` SHALL report `available: false`, return an empty
catalog, and resolve purchases/restores to the `unavailable` result without touching the network or
any SDK. Purchase entry points SHALL only exist inside the parent gate, and every purchase action
SHALL require an explicit parent confirmation step.

#### Scenario: The disabled provider is the default
- **WHEN** the billing provider is created without `EXPO_PUBLIC_BILLING_ENABLED=true`
- **THEN** it is the disabled provider and is `available: false`

#### Scenario: Purchases resolve as unavailable when disabled
- **WHEN** a parent attempts a catalog load, purchase, or restore with the disabled provider
- **THEN** the result reports `unavailable` and no side effects occur

#### Scenario: Children cannot initiate a purchase
- **WHEN** a child navigates the app
- **THEN** no purchase button or link exists outside the parent gate, and inside the gate a
  purchase requires an explicit confirm

### Requirement: Entitlement state and access resolution
A `useBillingStore` SHALL hold `owned: string[]`, `status`, and provider-backed actions; entitlements
are seeded from `loadEntitlements` at mount, and `resolveAccess(itemId, owned)` SHALL be a pure
function returning `owned` when the id is in the set and `locked` otherwise. Entitlements are
parent-account-level and SHALL NOT be stored per child profile.

#### Scenario: Owned items resolve to owned
- **WHEN** an item id is present in the owned entitlement set
- **THEN** `resolveAccess` returns `owned`

#### Scenario: Unowned items resolve to locked
- **WHEN** an item id is absent from the owned set
- **THEN** `resolveAccess` returns `locked`

#### Scenario: Hydration writes owned ids into the store
- **WHEN** the provider returns owned ids on load
- **THEN** the store exposes exactly those ids and a ready status

### Requirement: Child-facing premium gating
The play route SHALL NOT start a session for a premium game the account does not own; it SHALL render
a `premium-lock` screen instead and start the session only after the entitlement arrives. The Play
tab SHALL badge premium games that are not owned with a "For parents" note.

#### Scenario: A locked premium game shows the lock and starts no session
- **WHEN** `app/play/[gameId]` targets a premium game that is not owned
- **THEN** the route renders the lock screen and `startSession` is not called

#### Scenario: Ownership unlocks gameplay in the same route
- **WHEN** the owned set later contains the game's id
- **THEN** the route proceeds to start a session

#### Scenario: The Play tab badges locked premium games
- **WHEN** the Play tab lists a premium game that is not owned
- **THEN** the game card shows the "For parents" badge (testID `premium-badge`)

### Requirement: Parent shop with honest states
A `parent-shop` component inside the parent gate SHALL render the premium catalog with per-item
access state, "Purchases aren't available in this build yet." when the provider is unavailable,
"Restore purchases" only when the provider is available, and owned items marked as owned.

#### Scenario: Unavailable build shows the unavailable state
- **WHEN** the provider reports unavailable
- **THEN** the shop shows the unavailable note and no restore/purchase controls

#### Scenario: Owned and locked items are summarized
- **WHEN** the catalog has premium items
- **THEN** each owned item shows its owned state and each locked item shows locked, with no purchase
  control unless a parent has confirmed and the provider is available