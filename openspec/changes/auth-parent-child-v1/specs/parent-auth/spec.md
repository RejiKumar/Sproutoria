## Purpose

Enables parent authentication and secure sessions in WonderSprout: sign-up/sign-in with email/password and Google, a persistent authenticated state surface, and a parent gate that protects parent-only areas behind authentication.

## ADDED Requirements

### Requirement: Parent email/password sign-up and sign-in
The app SHALL let a parent create an account and sign in using an email address and password through Firebase Authentication, and SHALL surface clear validation errors without crashing.

#### Scenario: Successful sign-up
- **WHEN** a parent provides a valid new email and a password of at least the minimum required length
- **THEN** a Firebase Auth account is created and the parent is signed in

#### Scenario: Duplicate email sign-up
- **WHEN** a parent tries to sign up with an email that already belongs to a Firebase Auth account
- **THEN** the app reports that the email is already in use and stays signed out

#### Scenario: Invalid credentials sign-in
- **WHEN** a parent signs in with a wrong password or an email with no account
- **THEN** the app reports an invalid-credentials error and stays signed out

### Requirement: Parent Google sign-in
The app SHALL let a parent sign in with Google through the standard OAuth flow when Google sign-in configuration is present, exchanging the Google identity into a Firebase Auth credential.

#### Scenario: Google sign-in configured
- **WHEN** Google sign-in configuration is available and the parent completes the Google consent flow
- **THEN** the parent is signed in to Firebase Auth with the Google identity

#### Scenario: Google sign-in unconfigured
- **WHEN** Google sign-in configuration is absent
- **THEN** the Google option is shown as unavailable with a config hint and the app does not crash

### Requirement: Secure session state
The app SHALL maintain an observable parent session: a loading state while restoring, then a signed-in or signed-out state, with the signed-in parent identity available to consumers.

#### Scenario: Session restored on launch
- **WHEN** the app starts with an existing Firebase Auth session
- **THEN** the session state resolves to signed-in and the parent identity is available

#### Scenario: Signed-out launch
- **WHEN** the app starts with no stored Firebase Auth session
- **THEN** the session state resolves to signed-out

#### Scenario: Sign-out
- **WHEN** the signed-in parent signs out
- **THEN** the session state returns to signed-out and protected parent areas are no longer accessible

### Requirement: Parent gate
Parent-only areas and actions SHALL be protected by a parent gate that renders a loading indicator while the session is being restored, an unauthenticated prompt when signed out, and the protected content only when a parent is signed in.

#### Scenario: Signed-in parent accesses protected content
- **WHEN** a signed-in parent opens a parent-only surface
- **THEN** the protected content renders

#### Scenario: Signed-out parent accesses protected content
- **WHEN** a signed-out user opens a parent-only surface
- **THEN** the unauthenticated prompt renders instead of the protected content

#### Scenario: Loading during session restore
- **WHEN** the app is still resolving an existing session
- **THEN** the gate shows a loading indicator and neither protected content nor the sign-in prompt renders

### Requirement: Guarded Firebase authentication availability
Firebase Authentication SHALL be reachable only when the guarded Firebase configuration is present; otherwise authentication actions SHALL fail gracefully with an explicit unconfigured error and the app SHALL remain usable.

#### Scenario: Authentication without Firebase config
- **WHEN** an authentication action is attempted while Firebase is unconfigured
- **THEN** the action reports an unconfigured error without crashing

## ADDED Requirements

### Requirement: No unauthorized child-facing behaviors in auth
Authentication surfaces SHALL NOT introduce child accounts, child-to-child messaging, or any authentication beyond the parent account model.

#### Scenario: Only parent accounts are created
- **WHEN** any sing-up flow runs
- **THEN** the created account is a parent account and no child-facing messaging or public profile is created