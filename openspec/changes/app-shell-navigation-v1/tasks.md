## 1. Reusable Screen States

- [x] 1.1 Create `src/components/state-views.tsx` with `LoadingState`, `EmptyState`, and `ErrorState` (accepts `onRetry`) presentational components sharing the app's neutral styles
- [x] 1.2 Add an `isOfflineError` helper (error-shape classification only, no connectivity monitor) that decides when an error should render the offline-aware variant
- [x] 1.3 Export the components + helper from `src/components/index.ts` if one exists, else from `state-views.tsx` directly; keep imports aligned with the existing `@/components` convention

## 2. Tab Shell Routes

- [x] 2.1 Create `app/(tabs)/_layout.tsx` using expo-router `Tabs` with four tabs (index/Home, World, Play, Progress), consistent no-chrome header option, and emoji tab icons from a bundled constant
- [x] 2.2 Create `app/(tabs)/index.tsx` (Home tab) reading `useActiveChild()`: greet active child by nickname + avatar, or render an empty/onboarding state with a link to `/parent`
- [x] 2.3 Create `app/(tabs)/world.tsx` reading `useContentPack()` and rendering Loading / Empty (empty challenge list) / Error+retry states via the shared state views
- [x] 2.4 Create `app/(tabs)/play.tsx` with a scope-bound empty state ("games arrive in a later stage") linking to World; no game engine boot
- [x] 2.5 Create `app/(tabs)/progress.tsx` with a scope-bound empty state; no fabricated progression data

## 3. Parent Route & Root Stack

- [x] 3.1 Move the Stage 02 parent home component tree (child list, add form, delete, active-child selection, sign-out) from `app/index.tsx` into `app/parent.tsx`, still wrapped in `ParentGate`
- [x] 3.2 Update `app/sign-in.tsx` so successful email/password and Google sign-in routes to `/parent` instead of `/`
- [x] 3.3 Update `app/_layout.tsx` root `Stack` to host the `(tabs)` group, `parent`, and `sign-in` routes; keep QueryClientProvider, EnvBanner, StatusBar, and the lazy auth-init `useEffect` unchanged (no network at startup)
- [x] 3.4 Confirm `app/index.tsx` (now the Home tab) is no longer the parent surface and that no route redirects parent-only actions to `/`

## 4. Smoke Screen Cleanup

- [x] 4.1 Delete `app/smoke.tsx` and confirm removal does not break routing or tests (PO decision; default remove)
- [x] 4.2 Remove the smoke-screen reference from the README environment-matrix paragraph

## 5. Tests

- [x] 5.1 Add `src/components/__tests__/state-views.test.tsx`: loading indicator, empty message, error message + retry callback invocation, offline-aware variant
- [x] 5.2 Add `src/components/__tests__/offline.test.ts`: `isOfflineError` classification cases (connectivity-shaped error vs. server/validation error)
- [x] 5.3 Add Home tab test (e.g. `src/app-tests` or colocated): rendered greeting when an active child exists and empty prompt when none, using the established jest.fn module-mock pattern (mock `@/parents/hooks` and `expo-router`)
- [x] 5.4 Verify all existing suites (auth, parents, config, data, parent-gate) still pass unmodified

## 6. Quality Gates & Documentation

- [x] 6.1 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, and `npm test`; fix all findings
- [x] 6.2 Update README with the Stage 03 shell description, route map, and the no-startup-network guarantee for the tab shell
- [x] 6.3 Cross-check every scenario in `app-shell-navigation` and `screen-states` specs against implementation and record acceptance evidence in the final report

## 7. Acceptance Verification

- [x] 7.1 Confirm no Stage 04+ scope was introduced (no design system, content model, game engine/games, world-building, progression/rewards, child-profile/session, parent dashboard, offline sync/indicators, analytics/notifications/monetization, Cloud Functions, new backend)
- [x] 7.2 Confirm no new dependencies, no new Firebase environment variables, and no Firestore writes at startup
- [x] 7.3 Confirm git status reflects only Stage 03 changes on `qa`, prod untouched, and nothing is committed until PO approval