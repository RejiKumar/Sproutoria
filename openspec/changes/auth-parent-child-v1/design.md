## Context

WonderSprout's Stage 01 established the Expo/React Native/TypeScript app, a guarded Firebase initializer (`src/config/firebase.ts`) over the single production backend, a data-access facade pattern (`src/data/*`), Zustand, TanStack Query, and Jest test conventions. There is no auth, no parent/child model, and the Firebase initializer currently returns null for the PROD label. The Stage 02 roadmap objective (parent authentication, secure sessions, parent account, child profile creation/selection, parent gate, minimal child data) plus the locked architecture (parent = account owner; ≤ 3 child profiles with nickname/avatar/age band only; least-privilege rules) constrain everything below. Firebase is already installed; no new providers or Cloud Functions are introduced.

## Goals / Non-Goals

**Goals:**
- Parent authentication (email/password + Google) through the existing Firebase JS SDK, guarded exactly like Stage 01: the app boots and runs unauthenticated, and Google needs an optional env value that — when absent — renders a hint instead of crashing.
- A secure, persistent parent session surfaced through a Zustand store and a parent gate for parent-only surfaces.
- A parent-owned, minimal child profile model (nickname, avatar id, age band, child id) capped at three per parent, enforced both in the provider and in Firestore rules via deterministic child slots.
- Least-privilege Firestore rules committed as `firestore.rules` with `firebase.json` for deployment, plus `@react-native-async-storage/async-storage` for durable auth sessions.
- Tests for auth state, parent flows, child create/list/validation/ownership, and the parent gate; all existing gates stay green.

**Non-Goals:**
- No Stage 03 navigation shell, no game engine/games, no progression/rewards, no parent dashboard, no notifications/analytics, no child-facing session stage, no messaging/chat/public profiles, no Cloud Functions, no Storage usage, no offline sync.
- No child authentication accounts; children are plain documents owned by the parent.
- No Google OAuth client provisioning from code (that is a Google Cloud/Firebase console credential action); the code path is written and guarded.
- No Firestore emulator-based rules tests in CI; rules correctness is reviewed + provider-level ownership tests. (Emulator tests deferred — noted as a risk.)

## Decisions

### 1. Auth product refs live in `src/config/`, initialized on demand and guarded
Extend `src/config/firebase.ts` with cached, null-guarded `getAuthOrNull()` and `getFirestoreOrNull()` product handles. Remove the Stage 01 `isQa` gate on `getFirebaseApp()` so both QA and PROD shells resolve the same single production backend — consistent with Decision 14 (environment separation) and the explicit product direction that there is ONE Firebase project for both builds.
- Rationale: keeps initialization lazy (no Firebase network work at app import/startup), keeps all product references behind one module, and makes prod behave identically to qa for the same backend.
- Alternative: separate `firebase/auth.ts`/`firebase/firestore.ts` modules (rejected: more surface for the same guard).
- Test impact: `firebase.test.ts` replaces the "stays inert for prod" case with a "prod label initializes same backend" case.

### 2. Secure session persistence via AsyncStorage + `getReactNativePersistence`
Initialize Auth with `initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })` from `@firebase/auth` (re-exported by `firebase/auth`), so Firebase Auth sessions survive app restarts on device. This is the officially documented React Native persistence route.
- Rationale: durable "secure sessions" without introducing a server; tokens stay device-local in the platform storage AsyncStorage backs.
- Alternative: in-memory only (would sign parents out on every restart — fails the "secure session" requirement); `expo-secure-store` (rejected for auth persistence because Firebase's RN persistence API is AsyncStorage-shaped; evaluated, adapters add moving parts and are not the documented path).
- Dependency added: `@react-native-async-storage/async-storage` via `npx expo install`.

### 3. Google sign-in via `expo-auth-session` + `expo-web-browser`, credential-exchanged into Firebase
Open a Google OAuth browser flow with the `Google.auth` provider from `expo-auth-session/providers/google` using `EXPO_PUBLIC_GOOGLE_CLIENT_ID` (a Google Web OAuth client ID), then `GoogleAuthProvider.credential(idToken)` → `signInWithCredential`. Guarded: when the env value is absent, the provider exposes a `googleUnavailable` reason and the UI shows a hint. Uses the existing `wondersprout` app scheme as the redirect URI.
- Rationale: the Firebase JS SDK's web `signInWithPopup/Redirect` are not usable in React Native; `expo-auth-session` is the Expo-supported browser flow and needs no third-party native module beyond Expo's own `expo-web-browser`. This keeps the custom dev build surface Expo-managed.
- Alternatives: `@react-native-google-signin/google-signin` (rejected: third-party native module + config-plugin coupling when Expo-managed auth-session covers it); Firebase `signInWithPopup` (rejected: web-only).
- Credential caveat: `google-services.json` has an empty `oauth_client` list today, so the Google option is genuinely guarded until the FIT/GCP console provisions a Web client ID. Documented in README runbook.

### 4. Auth surfaced through a Zustand store; UI reads a `useAuth()` hook
`src/auth/store.ts` holds `status: 'loading' | 'signedOut' | 'signedIn'`, `uid`, `email`, and `provider`; it wires `onAuthStateChanged` once and exposes sign-up/sign-in/sign-out actions that call the `AuthProvider` facade. A thin `useAuth()` hook and a `ParentGate` component consume it.
- Rationale: matches the Stage 01 Zustand pattern, keeps the auth surface observable for the gate and future stages, and keeps Firestore providers separate.
- Alternative: TanStack Query for auth state (rejected: auth is event/subscription-driven, the recommended shape is Zustand/context).

### 5. Parent + child Firestore model with deterministic child slots
```
parents/{uid}/{ email?, createdAt, updatedAt }
parents/{uid}/children/slot0 | slot1 | slot2
  = { childId: "slotN", nickname, avatarId, ageBand, createdAt, updatedAt }
```
- Slot paths are fixed (`slot0..slot2`); a parent getter returns children from all three slots, omitting empty ones. Creating the fourth child is impossible because no writable-creation slot path remains — enforced in rules, not just the provider.
- Child document fields are restricted to exactly the minimal set by write-time rules (`request.resource.data` keys equality with allowed set + types).
- `childId` equals the slot id, giving future progression/dashboard stages a stable per-child link (Stage 09/11) without data migration.
- Rationale: deterministic ids let Firestore rules enforce the max-three cap without server-side aggregation (rules cannot COUNT children), satisfying the spec "bounded by rules" requirement directly.
- Alternatives: client-generated child ids + a rules-side count helper (rejected: rules cannot count across a subcollection); a fixed `children` array in the parent doc (rejected: no per-child doc for progression linkage; poor write concurrency).

### 6. Provider/facade boundary mirrors Stage 01 `src/data`
`src/parents/providers/ParentProvider.ts` (interface: `listChildren`, `createChild`, `deleteChild`, `getParentDoc`), `FirestoreParentProvider.ts` (implementation), `src/parents/index.ts` facade, `src/parents/hooks.ts` (`useChildProfiles` via TanStack Query; `useActiveChild` via the parent store). UI never touches Firestore directly.
- The facade is the seam where future stages (progress, dashboard) add reads without touching screens. Active-child selection is client-side only (no writes).
- Rationale: consistent with the locked `src/data` pattern and "content reads go through the data boundary".

### 7. Parent gate and routes
`app/index.tsx` becomes the parent home wrapped in `ParentGate`: loading → spinner; signed out → sign-in prompt linking to `/sign-in`; signed in → child list, add-child form, sign-out. `app/sign-in.tsx` is an open route with email/password + Google. No tab shell, no Stage 03 navigation.
- Rationale: Stage 03 owns the navigation shell; this stage opens authentication and child management on the existing routes with a gate, per scope control.

### 8. Validation module (pure, unit-testable)
`src/parents/validation.ts` validates nickname (trimmed, 1–24 chars), avatarId ∈ curated set, ageBand ∈ defined set, and child-cap by slot availability. UI and provider share it; errors are typed messages, not thrown strings.
- Avatar set is a small curated constant list (`sprout-1`…`sprout-6`), displayed locally — no uploads, no Storage.

### 9. Environment/dependency additions
- `.env.example`: document optional `EXPO_PUBLIC_GOOGLE_CLIENT_ID` (no real value). Required Firebase fields and the single-project validation are unchanged.
- `firebase.json` (firestore rules only) + `firestore.rules` committed as the source of truth; `.gitignore` updated so `firebase*.json` no longer swallows the intended `firebase.json` (service-account patterns stay ignored).
- README: document the new env var, the Google client-ID provisioning step, the session-persistence dependency, and the Firestore rules deploy step.

## Risks / Trade-offs

- **Google OAuth client ID not provisioned yet** (empty `oauth_client` in google-services.json) → Google option stays guarded with an on-screen hint; email/password path is fully functional; README documents the provisioning step. No crash.
- **Deterministic slot ids are less "relocatable" than uuid children** → childId is stable per slot and is the progress linkage; future stages read children via the provider, not via raw path assumptions.
- **No Firestore emulator rules tests in CI** → provider-level ownership tests + careful rules authoring; emulator-based rules tests can be added when a Firebase CLI credential/emulator run is approved (out of scope now).
- **`getReactNativePersistence` requires exact `@firebase/auth` import shape** → verified at implementation time; falls back to documented `firebase/auth` re-export if available.
- **AsyncStorage adds a native module** → the custom dev build already requires native modules (Rive/Skia/Reanimated); this one is Expo-supported and standard.
- **Rules enforcement of max-3 depends on slot paths**, not on counting → brittle only if a future stage adds a fourth path; the provider facade makes that a deliberate future decision, not an accidental packet leak.

## Migration Plan

Greenfield within the running app: sessions persist on-device going forward; no existing user data to migrate. Firestore collections are created lazily on first use; steps to enable are: (1) deploy `firestore.rules`, (2) enable Email/Password and Google sign-in methods in the Firebase console, (3) provision the Google Web OAuth client ID and set `EXPO_PUBLIC_GOOGLE_CLIENT_ID`. Rollback = stop initializing auth/Firestore (guarded refs return null) and rebuild; app still boots.

## Open Questions

- Exact Google Web OAuth client ID to use (provisioned in Google Cloud / Firebase when the PO provides it); only affects the env value, not the spec, design, or tasks.
- Whether age bands map to the concrete ranges resolved in Stage 05 (content) — design keeps age bands as data constants in `src/parents/`, resurfaced by the content stage without schema change.