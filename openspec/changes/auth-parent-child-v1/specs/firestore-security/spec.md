## Purpose

Defines least-privilege Firestore access controls for parent and child data: reads and writes are allowed only for the owning authenticated parent, anonymous reads and cross-parent access are denied, and child-slot creation is bounded.

## ADDED Requirements

### Requirement: Parent data read/write restricted to owner
Firestore rules SHALL permit reading and writing a parent document only when the requester is authenticated and owns that parent document. Anonymous access and access from other parents SHALL be denied.

#### Scenario: Owner reads and writes own parent document
- **WHEN** the authenticated owning parent reads or updates their own parent document
- **THEN** the operation succeeds

#### Scenario: Anonymous access denied
- **WHEN** an unauthenticated request reads or writes any parent document
- **THEN** the operation is denied

#### Scenario: Cross-parent access denied
- **WHEN** a parent tries to read or write another parent's document
- **THEN** the operation is denied

### Requirement: Child profile access restricted to owning parent
Firestore rules SHALL permit reading and writing child profile documents only when the requester is the authenticated parent who owns the child's parent path. Any other requester SHALL be denied.

#### Scenario: Owner reads and writes own children
- **WHEN** the authenticated owning parent reads, creates, or updates one of their own child profiles
- **THEN** the operation succeeds

#### Scenario: Anonymous child access denied
- **WHEN** an unauthenticated request accesses any child profile
- **THEN** the operation is denied

#### Scenario: Other parent child access denied
- **WHEN** a parent attempts to access another parent's child profiles
- **THEN** the operation is denied

### Requirement: Child profile deletion requires owner
Deleting a child profile SHALL be allowed only by the owning authenticated parent.

#### Scenario: Owner deletes own child profile
- **WHEN** the owning parent deletes one of their child profiles
- **THEN** the deletion succeeds

#### Scenario: Non-owner deletion denied
- **WHEN** any other requester attempts to delete a child profile
- **THEN** the operation is denied

### Requirement: Child slot count bounded by rules
The child-profile layout SHALL bound the number of child documents a parent can hold, enforced by the security rules without server-side aggregation: exactly three fixed slots exist per parent and each slot is create-once only.

#### Scenario: Create in an existing slot
- **WHEN** the owner attempts to create a child in a slot that already holds a child
- **THEN** the operation is denied unless it is a valid update by the owner

#### Scenario: No slot available for a fourth child
- **WHEN** all three fixed slots exist and a fourth child creation is attempted
- **THEN** the operation is denied because no slot path is writable for creation

### Requirement: Never injure public or cross-tenant access
Firestore SHALL deny all reads and writes that are not explicitly granted to an authenticated owner; there SHALL be no blanket public read rule and no rule that leaks child data.

#### Scenario: Global deny default
- **WHEN** a request matches no explicit allow condition
- **THEN** the request is denied by default

### Requirement: Write-time child field enforcement
Firestore rules SHALL validate the shape of child-profile writes so that only the minimal child fields (nickname, avatar, age band, and metadata) can be written, preventing unauthorized field injection.

#### Scenario: Non-minimal fields rejected
- **WHEN** a request writes a child profile containing fields outside the allowed set
- **THEN** the write is denied