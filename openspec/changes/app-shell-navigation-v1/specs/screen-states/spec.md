## Purpose

Defines the reusable loading, empty, error (with retry), and offline-aware error states that every data-reading surface in WonderSprout uses, so failed or empty data never silently renders a blank screen.

## ADDED Requirements

### Requirement: Loading state
Any surface that reads asynchronous data SHALL render a loading state while the request is pending, so the user sees progress instead of a blank screen.

#### Scenario: Query is pending
- **WHEN** a data-reading surface mounts while its query is still pending
- **THEN** a loading indicator is shown and no partial/empty content is displayed as final

### Requirement: Error state with retry
Any surface that reads asynchronous data SHALL render an error state when the request fails, including a retry action that re-attempts the failed request.

#### Scenario: Query fails
- **WHEN** a data query fails
- **THEN** an error message and a retry action are shown instead of a blank screen

#### Scenario: Retry succeeds after a transient failure
- **WHEN** a user activates retry and the underlying request then succeeds
- **THEN** the error state is replaced by the successfully loaded content

### Requirement: Empty state
Any surface that returns successfully with no data SHALL render an intentional empty state describing the situation and, where relevant, the path forward (for example prompting the parent to set up or select a child profile).

#### Scenario: Query succeeds with no results
- **WHEN** a data query succeeds but returns zero records
- **THEN** a descriptive empty state is rendered instead of a blank or fabricated surface

### Requirement: Offline-aware error handling
When a data request fails due to a lack of connectivity, the surface SHALL surface a recoverable offline-aware error (with retry) and SHALL NOT crash, without introducing background connectivity monitoring or offline-sync behavior that is not yet in scope.

#### Scenario: Request fails while offline
- **WHEN** a data request fails because the device is offline
- **THEN** an offline-aware error state is shown with a retry action and the app remains usable