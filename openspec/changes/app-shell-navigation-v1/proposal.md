## Why

WonderSprout currently boots into a flat stack where `app/index.tsx` is the parent home and the child-facing surfaces do not exist. The Stage 03 roadmap (*03-app-shell-navigation-v1*) calls for the app shell: Home, World, Play, Progress, and Parent navigation, plus loading, error, empty, and offline states — the skeleton every later stage (design system, content, games, progression, dashboard, child profile) plugs into. Without the shell, parents only see a single sign-in/child-management screen and there is no place for children to land, so the navigation and state-handling foundations must be established now, while keeping later-stage product scope out.

## What Changes

- Restructure Expo Router into a root stack that hosts a child-facing **tab group** (`app/(tabs)/`) with Home, World, Play, and Progress tabs, a gated **Parent** route (`app/parent.tsx`), and the existing open **sign-in** route (`app/sign-in.tsx`).
- Move the Stage 02 parent home (child list, add/delete, active-child selection, sign-out) from `app/index.tsx` to `app/parent.tsx`, still wrapped in `ParentGate`; `app/index.tsx` becomes the Home tab inside the tab group.
- Redirect successful sign-in into the parent area (`/parent`) so a parent lands back where they came from, instead of the child-facing Home tab.
- Add reusable screen-state components (`LoadingState`, `ErrorState` with retry, `EmptyState`) used by every data-reading surface; connectivity failures surface a recoverable offline-aware error with retry instead of a crash.
- Replace the disposable `app/smoke.tsx` diagnostic route (README smoke-screen reference updated or removed), since real screens are landing now (PO decision, default = remove).
- Keep every surface data-driven and minimal: World reads the existing bundled content pack facade, Play and Progress render empty/coming-soon states. No game engine, content model, progression, design-system, child-session, offline monitoring, or new backend work is introduced (those stages own their scope).
- Add tests for the new state components and the Home tab (active-child greeting / empty setup prompt) using the established mock patterns; all existing suites stay green.

## Capabilities

### New Capabilities
- `app-shell-navigation`: The file-based navigation shell — a child-facing tab group (Home, World, Play, Progress), a gated parent route, and the sign-in route; primary flows navigate correctly, parent-only surfaces stay protected, and placeholder tabs introduce no later-stage scope.
- `screen-states`: Reusable loading, error (with retry), empty, and offline-aware error states applied consistently across data-reading surfaces, so failed/empty data never silently renders a blank screen.

### Modified Capabilities
- None. No main spec files exist yet (`openspec/specs/` is empty); this change introduces its own delta specs alongside `auth-parent-child-v1` and `project-bootstrap`.

## Impact

- **New/modified source**: `app/_layout.tsx` (host the tab group + parent + sign-in routes; keep QueryClientProvider/EnvBanner/StatusBar and the lazy auth-init in `useEffect`); new `app/(tabs)/_layout.tsx` (Tabs) and `app/(tabs)/{index,world,play,progress}.tsx`; new `app/parent.tsx` (moved parent home); modified `app/sign-in.tsx` (redirect target); new `src/components/state-views.tsx` (shared state components); `app/index.tsx` and `app/smoke.tsx` replaced/potentially removed.
- **Dependencies**: none added. Tabs and navigation routing come from the already-installed `expo-router` (bottom-tabs are bundled transitively); safe-area, gesture-handler, reanimated are already present.
- **Environment**: no `.env`/Firebase changes.
- **Tests**: new suites under `src/components/__tests__` for the state components and the Home tab; existing suites (auth, parents, config, data, parent-gate) must pass unchanged.
- **Documentation**: README updated with the Stage 03 shell description, route map, and removal of the smoke-screen reference.
- **Removals/avoidance**: no new providers/backends, no game/content/progression/design-system/child-session/dashboard/analytics/notifications scope, no offline sync/indicators (owned by Stage 12), no Cloud Functions, no new collections created from code at startup.