## Purpose

Defines the minimal, parent-owned child profile data model: a parent owns up to three child profiles storing only a nickname, an avatar, and an age band, plus the identifier that future progression and dashboard stages will link to.

## ADDED Requirements

### Requirement: Parent owns multiple child profiles
A signed-in parent SHALL own their child profiles, and each profile SHALL be stored under the owning parent only.

#### Scenario: Child profile stored under owning parent
- **WHEN** a signed-in parent creates a child profile
- **THEN** the profile is stored under that parent and is visible to that parent

#### Scenario: Child profiles are not visible to other parents
- **WHEN** any other user attempts to read a child profile
- **THEN** the profile is not readable by them (server-enforced)

### Requirement: Maximum of three child profiles per parent
A parent SHALL be able to create at most three child profiles.

#### Scenario: Four-profile attempt rejected
- **WHEN** a parent who already has three child profiles attempts to create a fourth
- **THEN** the creation is rejected and the app reports the limit

### Requirement: Minimal child profile fields
Each child profile SHALL store only the minimal child data: a nickname, an avatar identifier, an age band, and the child identifier. It SHALL NOT store email, phone number, address, exact location, contacts, or public-profile information.

#### Scenario: Exactly the minimal fields are stored
- **WHEN** a child profile is created
- **THEN** the stored document contains only nickname, avatar id, age band, child id, and creation metadata

### Requirement: Child profile nickname validation
A child profile nickname SHALL be a non-empty trimmed string within a defined maximum length, and creation SHALL be rejected with a validation error otherwise.

#### Scenario: Blank nickname rejected
- **WHEN** a parent attempts to create a child profile with a blank or whitespace-only nickname
- **THEN** creation is rejected with a validation error

#### Scenario: Overlong nickname rejected
- **WHEN** a parent attempts to create a child profile with a nickname longer than the defined maximum
- **THEN** creation is rejected with a validation error

### Requirement: Child profile avatar selection
A child profile SHALL reference at least one predefined avatar identifier from the app's curated avatar set; free-form uploads and arbitrary strings SHALL be rejected.

#### Scenario: Valid avatar id accepted
- **WHEN** a parent creates a child profile with a valid predefined avatar id
- **THEN** the profile is created with that avatar id

#### Scenario: Unknown avatar id rejected
- **WHEN** a parent attempts to create a child profile with an avatar id not in the curated set
- **THEN** creation is rejected with a validation error

### Requirement: Child profile age band
A child profile SHALL carry a valid age band from the app's defined set, and an invalid or missing age band SHALL be rejected.

#### Scenario: Valid age band accepted
- **WHEN** a parent creates a child profile with a valid age band
- **THEN** the profile is created with that age band

#### Scenario: Invalid age band rejected
- **WHEN** a parent attempts to create a child profile with an age band outside the defined set
- **THEN** creation is rejected with a validation error

### Requirement: Progress linkage identifier
Each child profile SHALL expose the child identifier that future progression and dashboard stages will use to link progress data without restructuring the data model now.

#### Scenario: Child id available for future stages
- **WHEN** a child profile is read
- **THEN** its child identifier is surfaced through the data boundary

### Requirement: Child profile retrieval and selection
A signed-in parent SHALL be able to list their own child profiles and select one as the active child for use by subsequent stages.

#### Scenario: Parent lists their children
- **WHEN** a signed-in parent requests their children
- **THEN** the owned child profiles are returned through the data boundary

#### Scenario: No children yet
- **WHEN** a signed-in parent has no child profiles
- **THEN** an empty result is returned with no error

#### Scenario: Child selected for later stages
- **WHEN** a parent selects one of their child profiles
- **THEN** the selected child is surfaced as the active child without writing any game or progression data

### Requirement: No child accounts or public profiles
Child profiles SHALL NOT create Firebase Auth accounts, and SHALL NOT be exposed as public profiles, public chat identities, or searchable identities.

#### Scenario: No auth account per child
- **WHEN** a child profile is created
- **THEN** no Firebase Auth account is created for the child