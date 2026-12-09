## Why

WonderSprout is a children's learning app where the parent is the account owner and customer. Stage 01 stood up the Expo/React Native/TypeScript foundation with a single production Firebase backend (`wondersprout-759a5`), a guarded Firebase initializer, and a data-access facade — but there is no authentication and no way to represent a parent's children. Per the roadmap (02-auth-parent-child-v1) and the foundation's privacy/product principles, the app must let a parent sign in, own up to three minimal child profiles, and have parent-only surfaces protected by a parent gate — with least-privilege Firestore rules and no unnecessary child personal data.

## What Changes

- Add parent authentication via Firebase Auth: email/password sign-up and sign-in, and Google sign-in through the standard Expo OAuth flow exchanged into a Firebase credential. Auth state is surfaced through a Zustand store and drives a parent gate.
- Keep the Stage 01 guard philosophy: email/password works from the existing Firebase config; Google sign-in requires an optional `EXPO_PUBLIC_GOOGLE_CLIENT_ID` (Web OAuth client ID) and renders a config hint when absent, never crashing. `getFirebaseApp()` stops filtering on the build label so both QA and PROD builds use the same single backend.
- Add a parent account + minimal child profile data model in Firestore using deterministic child slots (`parents/{uid}/children/slot0|slot1|slot2`) so the max-three limit is enforced by security rules without server-side aggregation.
- Child profiles store ONLY a nickname, an avatar (a curated local id, never an upload), an age band, and the deterministic child id that future progression/dashboard stages will link to. No email, phone, address, location, contacts, or public profile data.
- Add a parent gate (loading / signed-out / signed-in) protecting the parent administration surface; sign-in, sign out, list children, add child (up to three), and select the active child for later stages.
- Add least-privilege Firestore security rules (owner-only reads/writes, create-only per child slot, no public access) committed as `firestore.rules` with deployment documented as a console action.
- Add tests for auth state transitions, parent flows, child create/list/validation, parent/child ownership boundaries, and the parent gate.

## Capabilities

### New Capabilities
- `parent-auth`: Parent authentication (email/password + Google) behind the guarded Firebase config, secure session state, sign-up/sign-in/sign-out, and the parent gate protecting parent-only surfaces.
- `child-profiles`: A parent owns up to three minimal child profiles (nickname, avatar, age band, child id); create, list, and select flows with ownership boundaries and field validation; no unnecessary child data.
- `firestore-security`: Least-privilege Firestore security rules enforcing owner-only access to parent data, create-only per-child-slot writes (max three enforced in rules), and no blanket/public access.

### Modified Capabilities
- None. No main spec files exist yet (repository `openspec/specs/` is empty); this change introduces the first delta specs alongside `project-bootstrap`.

## Impact

- **New dependencies** (all via `npx expo install`, Expo SDK-compatible): `@react-native-async-storage/async-storage` (persistent Firebase auth sessions), `expo-auth-session` + `expo-web-browser` (Google OAuth in the custom dev build). No new infrastructure provider; `firebase` JS SDK is already installed.
- **New/modified source**: `src/config/firebase.ts` (add guarded `getAuth()`/`getFirestore()` product refs; drop the build-label gate so both shells use the single backend); new `src/auth/` module (types, provider, facade, Zustand store, hooks); new `src/parents/` module (child profile types, validation, provider, facade, hooks, constants); new `firestore.rules` and `firebase.json`; new routes `app/sign-in.tsx` and a gated parent home on `app/index.tsx`.
- **Environment**: optional `EXPO_PUBLIC_GOOGLE_CLIENT_ID` documented in `.env.example`; validated Firebase manifest unchanged (single backend `wondersprout-759a5`).
- **Tests**: new suites under `src/auth/__tests__` and `src/parents/__tests__`; `src/config/__tests__/firebase.test.ts` updated for the removed label gate.
- **Firebase console / Google Cloud (credential actions, NOT repo code)**: enable the Sign-in methods (Email/Password and Google) for the production project; provision the Google Web OAuth client ID; deploy `firestore.rules`. Until then auth flows stay guarded and fail gracefully, mirroring Stage 01.
- **Removals/avoidance**: no Stage 03 navigation shell, no games, no progression/rewards, no parent dashboard, no child experience stage, no messaging/chat/public profiles, no Firestore collections created from code at startup, no Cloud Functions, no new backend.