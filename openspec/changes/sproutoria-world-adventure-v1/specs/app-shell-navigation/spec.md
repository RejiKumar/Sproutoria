## Purpose

Child navigation in Sproutoria is three destinations, not four. The entry point of the app is the
living world, browsing and journeying moves to DISCOVER, and identity and creations move to ME. This
change supersedes the four-tab Home/World/Play/Progress shell because that shell split one idea
("go and learn") across three screens and left a child with no obvious next action.

## MODIFIED Requirements

### Requirement: Child-facing tab navigation shell

The app SHALL present a bottom tab navigator with exactly three child-facing tabs - WORLD, DISCOVER, and
ME - reachable as distinct routes, with tab state and back/forward navigation managed by Expo Router.
The app's launch route SHALL be WORLD. There SHALL be no child-facing Home or Play tab. Play SHALL
remain reachable as a route pushed from an adventure stage or a world location, and Progress SHALL
remain reachable as a section of ME.

#### Scenario: Tabs render at launch
- **WHEN** the app launches to the root route
- **THEN** the WORLD tab is shown and DISCOVER and ME are reachable from a bottom tab bar labelled `WORLD`, `DISCOVER`, and `ME`

#### Scenario: Exactly three child tabs exist
- **WHEN** the child-facing tab navigator is inspected
- **THEN** it contains three tabs and no tab is labelled `Home` or `Play`

#### Scenario: Switching tabs preserves the active tab
- **WHEN** a user selects a different tab
- **THEN** the corresponding screen renders and the tab bar reflects the active tab

#### Scenario: The world is the launch destination
- **WHEN** the app is cold-launched
- **THEN** the first child-facing route rendered is the world surface, not a dashboard or tab menu

#### Scenario: Play is still reachable without a Play tab
- **WHEN** a child selects a world location or an adventure stage that requires play
- **THEN** the play route is pushed and starts the intended level

### Requirement: Home tab reflects the active child

The child-facing entry surface SHALL reflect the active child. The surface that replaces the former Home
tab SHALL derive its content from the active child profile and SHALL render a deliberate empty state
when no child is active.

#### Scenario: Entry surface shows the active child's world
- **WHEN** an active child exists
- **THEN** the entry surface renders that child's world state and next suggested activity

#### Scenario: Entry surface with no active child
- **WHEN** no child profile is active
- **THEN** the entry surface renders an explicit prompt to choose or add a child and does not render
  another child's progress

### Requirement: Placeholder tabs are data-driven and scope-bound

Each child-facing tab SHALL render from data scoped to the active child, and each SHALL provide explicit
loading, empty, and error states. No child-facing tab SHALL hard-code progress, rewards, or content.

#### Scenario: Tabs are scoped to the active child
- **WHEN** a tab renders progression, rewards, or creations
- **THEN** the values shown are those of the active child only

#### Scenario: Every tab has explicit states
- **WHEN** a tab has no data, is loading, or fails to load
- **THEN** it renders the matching explicit state rather than an empty or misleading surface
