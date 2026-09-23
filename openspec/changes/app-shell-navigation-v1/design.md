## Context

The repo currently boots a flat Expo Router stack: `app/_layout.tsx` (QueryClientProvider + EnvBanner + StatusBar + lazy auth-init in `useEffect`), `app/index.tsx` (the Stage 02 parent home wrapped in `ParentGate`), `app/sign-in.tsx` (open route), and `app/smoke.tsx` (disposable diagnostic). Zustand stores/navigation-enabled hooks (`useAuth`, `useChildProfiles`, `useActiveChild`, `useContentPack`) and the `src/data` facade already exist. See proposal.md for motivation; the delta specs (`app-shell-navigation`, `screen-states`) state the required behavior. Everything is Expo Router ~57, React 19, RN 0.86, strict TS, jest-expo + TLRN (`await render(...)`), with the production Firebase backend resolved through `src/config/firebase.ts` (guarded/lazy, no startup network calls). Per Stage 02, the parent home must stay gate-protected and stages 04+ keep their scope.

## Goals / Non-Goals

**Goals:**
- A file-based navigation shell: root stack → tab group for Home/World/Play/Progress, a gated `parent` route, and the open `sign-in` route.
- Reuse the Stage 02/03 hooks and the `src/data` facade for all data reads; UI never touches Firestore directly.
- Consistent loading / empty / error(retry) / offline-aware error states via one reusable `state-views` component set.
- Route maps that keep the app booting with zero Firebase network calls.
- Tests for the new state components and the Home tab (active-child/no-active-child) that pass under the existing jest-expo + TLRN mock patterns.

**Non-Goals:**
- No design system (Stage 04), no content model (05), no game engine/games (06/07), no world-building (08), no progression/rewards (09), no child-session/profile stage (10), no parent dashboard (11), no offline sync/indicators (12), no analytics/notifications/monetization. Placeholder tabs ship only scoped empty states.
- No new dependencies, no new Firebase collection writes, no new environment variables, no Cloud Functions, no new backend.

## Decisions

### 1. Root stack hosts a tab group, the parent route, and sign-in
`app/_layout.tsx` keeps the existing providers and lazy auth-init and renders one `Stack` whose screens are: the `(tabs)` group (the child-facing shell), `parent`, and `sign-in`. Route URLs become `/` (Home tab), `/world`, `/play`, `/progress`, `/parent`, `/sign-in`.
- Rationale: matches locked Expo Router architecture, keeps the parent and child shells distinct route groups (Stage 10 will build on the child split), and lets `sign-in` stay an open, stacked route above the tabs.
- Alternatives: putting the parent route inside the tab group (rejected: a "Parent" tab would sit among child tabs and weaken gating); a root stack with individual flat screens (rejected: no tab bar for the five primary child surfaces).

### 2. Expo Router `Tabs` for the child-facing shell
`app/(tabs)/_layout.tsx` uses expo-router's `Tabs` navigator (react-navigation bottom-tabs, already wired through expo-router 57) for Home / World / Play / Progress, `headerShown` kept consistent with the app's no-chrome style, and a tab icon rendered from a bundled emoji/character constant — no icon package needed.
- Rationale: zero new dependencies; typed routes already enabled; consistent with the locked stack.
- Alternative: a custom bottom bar (rejected: reinvents navigation state handling and adds risk for no benefit this stage).

### 3. Parent home moves to `app/parent.tsx`; index becomes the Home tab
The Stage 02 parent home content (child list, add form, delete, active-child selection, sign-out) moves verbatim from `app/index.tsx` into `app/parent.tsx` wrapped in `ParentGate`. `app/index.tsx` becomes the child-facing Home tab inside `(tabs)`.
- Rationale: preserves Stage 02 behavior and tests for the gated parent surface, while giving children a first-class landing tab. Sign-out lives where parents manage profiles, matching today's flow.
- Sign-in redirect: `app/sign-in.tsx` `router.replace('/')` becomes `router.replace('/parent')` so a parent lands back in the parent area (the divergence point), matching the gate prompt that sent them to sign-in.

### 4. Home tab greeting via `useActiveChild()`
The Home tab reads `useActiveChild()` (already implemented: `children` query + `activeChildId` selection). With an active child it greets nickname + avatar; with none, it renders an `EmptyState` prompting the parent to set up/select a child profile (linking to `/parent`).
- Rationale: reuses existing hooks and the active-child selection already in the parent store; no new state.
- Alternative: deriving greeting from raw `useChildProfiles()` + manual lookups (rejected: duplicates `useActiveChild`).

### 5. Single `state-views` component set in `src/components/state-views.tsx`
One file exports `LoadingState`, `EmptyState`, and `ErrorState` (with `onRetry`). Surfaces compose them from React Query's `isPending/isError/data` alongside a small `isOfflineError` helper (maps a failed query's error to blame connectivity when the error lacks server context), so a network failure renders the offline-aware variant with retry.
- Rationale: one source of truth for the four required states, strongly typed, unit-testable, and reused by the tabs and future stages.
- Alternative: one component per file (rejected: noise for three tiny presentational components); an ErrorBoundary wrapper (rejected: React Query already provides per-query state; boundaries add a second, redundant mechanism this stage).

### 6. Offline awareness is intent-based, not connectivity-monitored
The offline-aware error render is driven by the failing query's error classification, not by a network listener. There is no connectivity monitor, queueing, or caching beyond React Query's existing `staleTime/Infinity` defaults. Stage 12 owns real offline indicators/sync.
- Rationale: satisfies "offline-aware, recoverable, no crash" without importing Stage 12 scope or a new dependency (`@react-native-community/netinfo` etc.).
- Alternative: adding NetInfo globally now (rejected: offloads the roadmap's offline stage into the shell stage and adds a native dep early).

### 7. World/Play/Progress tabs are placeholders, data-driven off existing hooks
- **World**: reads `useContentPack()` (existing `src/data` facade) and renders its state: loading spinner, empty state when `challenges: []` (the bundled pack today ships an empty list), error+retry otherwise.
- **Play**: renders a scoped empty state ("games arrive in a later stage") with a link back to the World tab; no game engine boot.
- **Progress**: renders a scoped empty state; no fabricated progression data.
- Rationale: each tab exercises a real state path (World = loading/empty/error through the data facade), Play/Progress cover the remaining surfaces without inventing later-stage data.
- Alternative: hardcoding look-and-feel content on each tab (rejected: violates the data-driven and scope-bound rules, duplicates effort).

### 8. `app/smoke.tsx` removed (PO decision, default remove)
The disposable diagnostic route (Skia/Rive/Reanimated/environment smoke) is deleted along with its README mention once real screens land; it is not referenced by any route. Kept only if the PO wants a standing native-animation smoke — but the design-system stage will reintroduce those animations authentically.
- Rationale: the screen's own header says "delete before real screens land"; keeping it adds an orphan route with no guardrails.

## Risks / Trade-offs

- **Tab navigator + lazy auth timing** → auth-init stays in the root layout `useEffect` above the tabs, so the gate and greeting see the same store state as today; tab mounts remain network-silent → mitigation: keep `app/_layout.tsx` mount-order unchanged and verify cold-start silence in tests/review.
- **Moving the parent home risks regressing Stage 02 flows** → move reuses the exact component tree from `app/index.tsx`; existing `ParentGate` and parents/auth tests stay green as the regression net; cross-check that no route hardcodes `/` for parent-only actions.
- **Offline classification via error heuristic can misfire** → `isOfflineError` only branches on connectivity-shaped errors and otherwise falls back to the plain error state; the spec only requires a recoverable offline-aware error, not perfect detection.
- **`useContentPack` currently returns an empty pack** → World tab will show its empty state until Stage 05 ships content; the loading/error paths are still covered by tests via mocked hooks, and the facade prevents dead code.
- **Emoji tab icons are a stopgap** → visually replaced by the design system stage; acceptable because this stage commits to zero new dependencies and data-driven placeholders.

## Migration Plan

Greenfield within the running app: route changes are declarative in `app/`; no schema or environment changes, no data migration, no Firestore writes at startup. Rollback = revert the `app/` route files and `state-views` additions; prior screens remain valid.

## Open Questions

- None. The smoke-screen retention is a PO binary (default remove) that does not alter specs, approach, or tasks.