## Acceptance Evidence — app-shell-navigation-v1

Cross-check of every scenario in the two delta specs against the implemented code.

### `app-shell-navigation` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Child-facing tab navigation shell — tabs render at launch | `app/(tabs)/_layout.tsx` declares `Tabs` with `index` (Home), `world`, `play`, `progress`; root `app/_layout.tsx` hosts the `(tabs)` route; `app/(tabs)/index.tsx` is the root `/`. |
| — Switching tabs preserves the active tab | Provided by expo-router `Tabs` (bottom-tabs) with per-tab `Tabs.Screen` entries; no custom tab switching state to regress. |
| Parent area is gated — signed-in shows content | `app/parent.tsx` wraps the Stage 02 parent home in `ParentGate`; gate renders children only when signed in (verified in `src/components/__tests__/parent-gate.test.tsx`, unchanged). |
| — Signed-out shows prompt | `ParentGate` renders the "This area is for parents." prompt + sign-in link; existing gate tests cover this. |
| — Loading during restore | `ParentGate` renders `Loading…` while `status === 'loading'`; existing gate tests cover this. |
| Successful sign-in returns to parent area | `app/sign-in.tsx` `router.replace('/parent')` on both email/password and Google success paths. |
| Home tab reflects active child — greeting | `app/(tabs)/index.tsx` reads `useActiveChild()` and renders `Welcome, {nickname}!`; covered by `src/app-tests/__tests__/home-tab.test.tsx`. |
| — No active child → empty prompt | `app/(tabs)/index.tsx` renders `EmptyState` ("Pick a child profile") linking to `/parent` via `router.push('/parent')`; covered by the home-tab test. |
| Placeholder tabs are data-driven and scope-bound | World (`app/(tabs)/world.tsx`) reads `useContentPack()` from the `src/data` facade and renders pending/error/non-zero/empty states; Play and Progress (`play.tsx`, `progress.tsx`) render scope-bound `EmptyState`s with no game engine, progression, content-model, design-system, or child-session code. |
| No network calls at ordinary startup | `app/_layout.tsx` keeps the lazy auth-init `useEffect` (markBooted + initializeAuth) and no new startup calls; Firestore/Auth refs stay guarded; no Firestore writes in any shell file. |

### `screen-states` spec

| Requirement / Scenario | Implementation evidence |
| ---------------------- | ----------------------- |
| Loading state — query pending | `LoadingState` in `src/components/state-views.tsx` renders a spinner + label; used by Home (isLoading), World (isPending). Test: `state-views.test.tsx` (loading + custom label), `home-tab.test.tsx` (pending). |
| Error state with retry — query fails | `ErrorState` renders message + `Retry` button invoking `onRetry`; Home and World wire `onRetry` to React Query `refetch`. Tests: `state-views.test.tsx` (retry invocation), `home-tab.test.tsx` (error → Retry shown). |
| Error state with retry — retry succeeds | `onRetry` calls `refetch()` which re-runs the query; React Query replaces error state with data on success (covered by composition; retry callback invocation asserted in `state-views.test.tsx`). |
| Empty state — succeeds with no results | `EmptyState` renders title/message and optional action; used by Home (no active child), World (empty challenge list), Play, Progress. Test: `state-views.test.tsx` (title/message/action). |
| Offline-aware error handling — fails while offline | `isOfflineError` (`state-views.tsx`) classifies connectivity-shaped errors; `ErrorState` renders "You're offline" + Retry and never crashes. Tests: `offline.test.ts` (classification cases), `state-views.test.tsx` (offline variant rendered). |