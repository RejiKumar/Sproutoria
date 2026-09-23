## Purpose

Provides the file-based navigation shell for WonderSprout: a child-facing tab group (Home, World, Play, Progress), a parent-gated parent route, and the sign-in route, so primary flows navigate correctly while later-stage product scope stays out.

## ADDED Requirements

### Requirement: Child-facing tab navigation shell
The app SHALL present a bottom tab navigator with four child-facing tabs — Home, World, Play, and Progress — reachable as distinct routes, with tab state and back/forward navigation managed by Expo Router.

#### Scenario: Tabs render at launch
- **WHEN** the app launches to the root route
- **THEN** the Home tab is shown and the World, Play, and Progress tabs are reachable from a bottom tab bar

#### Scenario: Switching tabs preserves the active tab
- **WHEN** a user selects a different tab
- **THEN** the corresponding screen renders and the tab bar reflects the active tab

### Requirement: Parent area is gated
The parent area SHALL be a distinct route wrapped in the parent gate, rendering a loading indicator during session restore, a sign-in prompt when signed out, and the parent content only when signed in.

#### Scenario: Signed-in parent opens the parent route
- **WHEN** a signed-in parent opens the parent route
- **THEN** the parent management content (child list, add/delete child, sign-out) renders

#### Scenario: Signed-out user opens the parent route
- **WHEN** a signed-out user opens the parent route
- **THEN** the parent gate shows the unauthenticated prompt instead of the parent content

#### Scenario: Session loading on the parent route
- **WHEN** the parent route opens while the session is still restoring
- **THEN** a loading state is shown and neither parent content nor the sign-in prompt renders

### Requirement: Successful sign-in returns to the parent area
After a successful email/password or Google sign-in from the sign-in route, the app SHALL route the parent to the parent area rather than the child-facing Home tab.

#### Scenario: Sign-in completes
- **WHEN** a parent successfully signs in on the sign-in route
- **THEN** the parent is routed to the parent area

### Requirement: Home tab reflects the active child
The Home tab SHALL greet the currently active child when one is selected, and SHALL prompt the parent to set up or select a child profile when there is no active child, without exposing any child's private data beyond nickname and avatar.

#### Scenario: Active child selected
- **WHEN** a child profile is active and the Home tab is open
- **THEN** the Home tab greets that child by nickname with their avatar

#### Scenario: No active child
- **WHEN** no child profile is active and the Home tab is open
- **THEN** the Home tab shows an empty/onboarding state directing the parent to set up or select a child profile

### Requirement: Placeholder tabs are data-driven and scope-bound
The World, Play, and Progress tabs SHALL render placeholder surfaces driven by existing content/data hooks (for example the bundled content pack facade) with loading, empty, error, and retry handling, and SHALL NOT implement gameplay, content-model, progression, design-system, or child-session functionality that belongs to later stages.

#### Scenario: World tab with no content released
- **WHEN** the World tab opens and the content pack exposes no released challenges
- **THEN** the World tab renders its placeholder/empty state instead of fabricated content

#### Scenario: Play tab before games exist
- **WHEN** the Play tab opens before any game engine exists
- **THEN** the Play tab renders a scope-bound placeholder/empty state and does not boot a game

#### Scenario: Progress tab before progression exists
- **WHEN** the Progress tab opens before progression/rewards exist
- **THEN** the Progress tab renders a scope-bound placeholder/empty state and shows no fabricated progress data

### Requirement: No network calls at ordinary startup
The root layout SHALL keep booting without any Firebase network calls; auth and Firestore remain guarded and lazy, and the navigation shell changes SHALL NOT introduce startup network traffic.

#### Scenario: Cold start stays quiet
- **WHEN** the app starts fresh on Home
- **THEN** no Firebase network calls are made during the navigation shell boot