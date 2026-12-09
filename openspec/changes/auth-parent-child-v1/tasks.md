## 1. Config & Dependencies

- [x] 1.1 Install `@react-native-async-storage/async-storage`, `expo-auth-session`, and `expo-web-browser` via `npx expo install`
- [x] 1.2 Extend `src/config/firebase.ts`: cache and expose guarded `getAuthOrNull()` and `getFirestoreOrNull()`; remove the `isQa` gate so both QA and PROD shells resolve the identical single backend (`wondersprout-759a5`)
- [x] 1.3 Configure Auth in `src/config/firebase.ts` with `getReactNativePersistence(AsyncStorage)` for durable device-local sessions
- [x] 1.4 Add optional `EXPO_PUBLIC_GOOGLE_CLIENT_ID` to `.env.example` (documented as a Google Web OAuth client ID; no real value); keep the validated Firebase manifest unchanged

## 2. Auth Types & Provider

- [x] 2.1 Create `src/auth/types.ts`: `AuthStatus`, `ParentIdentity` (uid, email), `AuthErrorKind`, and a guarded `GoogleAvailability` model
- [x] 2.2 Create `src/auth/providers/AuthProvider.ts` interface: restore session, signUpWithEmail, signInWithEmail, signInWithGoogle, signOut, and observer subscription
- [x] 2.3 Create `src/auth/providers/FirebaseAuthProvider.ts`: Firebase Auth implementation with error normalization (email-in-use, invalid-credentials, unconfigured) and guarded behavior
- [x] 2.4 Create `src/auth/providers/GoogleAuthProvider.ts`: `expo-auth-session` Google flow → `GoogleAuthProvider.credential(idToken)` → `signInWithCredential`; reports `googleUnavailable` when `EXPO_PUBLIC_GOOGLE_CLIENT_ID` is absent; never throws at import time

## 3. Auth Store, Hooks & Gate

- [x] 3.1 Create `src/auth/store.ts` (Zustand): `status` (loading/signedOut/signedIn), `uid`, `email`, `provider`, with `initialize()`, `signUp()`, `signIn()`, `signInWithGoogle()`, `signOut()` wired to the provider
- [x] 3.2 Create `src/auth/hooks.ts`: `useAuth()` selector hook and `useAuthActions()`
- [x] 3.3 Create `src/components/parent-gate.tsx`: renders loading / unauthenticated prompt / protected children based on auth status
- [x] 3.4 Ensure auth initialization is lazy and guarded (no Firebase network calls at app startup; Firestore/Auth stay inert until a signed-in flow or gate read requires them)

## 4. Parent & Child Data Model

- [x] 4.1 Create `src/parents/types/profile.ts`: `ChildProfile`, `AgeBand`, `AvatarId`, `AGE_BANDS`, `AVATAR_IDS`, `MAX_CHILDREN` (3), `CHILD_SLOT_IDS` (`slot0|slot1|slot2`)
- [x] 4.2 Create `src/parents/validation.ts`: typed validation for nickname (trimmed, 1–24 chars), avatarId ∈ curated set, ageBand ∈ defined set, and child-cap by available slot
- [x] 4.3 Create `src/parents/providers/ParentProvider.ts` interface: `getParent`, `listChildren`, `createChild`, `deleteChild`, `getChild`
- [x] 4.4 Create `src/parents/providers/FirestoreParentProvider.ts`: reads/writes `parents/{uid}` and child slots, lazy and guarded via `getFirestoreOrNull()`, ownership-scoped (always resolves the path from the signed-in uid, never accepts a caller-supplied uid)
- [x] 4.5 Create `src/parents/index.ts` facade exporting the active parent provider and types (UI never imports the provider directly)
- [x] 4.6 Create `src/parents/hooks.ts`: `useChildProfiles()` (TanStack Query), `useCreateChild()`, `useDeleteChild()`, and `useActiveChild()` (client-side selection via a parent Zustand store)

## 5. Firestore Security Rules

- [x] 5.1 Author `firestore.rules`: deny-all default; owner-only read/write on `parents/{uid}`; owner-only subcollection access on child slots; create-only for empty slots and no writable path for a fourth child; write-time field allow-list for child docs; owner-only delete
- [x] 5.2 Add `firebase.json` with the firestore rules reference; adjust `.gitignore` so `firebase.json` is committable while service-account/firebase secret JSON remains ignored
- [x] 5.3 Document Firestore rules deployment and auth sign-in method enablement in the README (console steps; no automated deploy in CI)

## 6. Routes & Parent Screen

- [x] 6.1 Create `app/sign-in.tsx`: email/password sign-in + sign-up form, Google option (with unconfigured hint), validation/error display, loading state
- [x] 6.2 Rework `app/index.tsx` into the parent home wrapped in `ParentGate`: child list, add-child form (nickname/avatar/age band), delete, limited to three; sign-out; no Stage 03 navigation shell
- [x] 6.3 Keep the root layout (`app/_layout.tsx`) booting with no network calls; auth/firestore initialize lazily

## 7. Tests

- [x] 7.1 `src/config/__tests__/firebase.test.ts`: update to assert both QA and PROD labels resolve the single production backend; auth/firestore refs are null when unconfigured
- [x] 7.2 `src/auth/__tests__/store.test.ts`: session restore (signed-in/out/loading), sign-up/sign-in/sign-out transitions, error normalization with the provider mocked
- [x] 7.3 `src/auth/__tests__/google.test.ts`: Google sign-in credential exchange; `googleUnavailable` when config absent; no throw at import
- [x] 7.4 `src/parents/__tests__/validation.test.ts`: nickname/avatar/age-band/cap validation cases
- [x] 7.5 `src/parents/__tests__/provider.test.ts`: Firestore owner-scoped reads/writes, create into first available slot, delete, ownership boundaries (never uses caller-supplied uid), unconfigured guard
- [x] 7.6 `src/components/__tests__/parent-gate.test.tsx`: loading / signedOut prompt / signedIn children rendering with the store mocked
- [x] 7.7 Add companion tests for `useChildProfiles`/`useCreateChild` hook behavior through the facade

## 8. Quality Gates & Documentation

- [x] 8.1 Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, and `npx expo-doctor`; fix all findings
- [x] 8.2 Update README: auth flows, Google client-ID provisioning step, session persistence, Firestore rules deploy step, and the root-layout no-network-at-startup guarantee
- [x] 8.3 Run `expo prebuild --platform android` + `sync-google-services` to confirm the added native dependencies prebuild cleanly
- [x] 8.4 Cross-check every scenario in `parent-auth`, `child-profiles`, and `firestore-security` specs against implementation and record acceptance evidence in the final report

## 9. Acceptance Verification

- [x] 9.1 Confirm no Stage 03+ scope was introduced (no nav shell, no games, no progression/dashboard, no monetization, no analytics stage, no offline sync, no notifications, no Cloud Functions, no new backend)
- [x] 9.2 Confirm parent data cannot be read/written anonymously or cross-parent (rules review)
- [x] 9.3 Confirm child data is minimal (no email/phone/address/location/contacts/public profile)
- [x] 9.4 Confirm `getFirebaseApp()` is not production-gated anymore and both build labels resolve the single production backend
- [x] 9.5 Confirm git status reflects only Stage 02 changes on `qa`, prod untouched, and nothing is committed until PO approval