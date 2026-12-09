## Purpose

Gives parents a read-only, gated view of what their children are learning: a per-child dashboard with
activity, skills practiced, games completed, seven-day trends, deterministic recommendations, and
world progress — all derived on-device from the per-child progression store and the bundled content
pack, without new services, analytics SDKs, or Firestore changes.

## ADDED Requirements

### Requirement: Parent-visible learning summaries
The parent area SHALL present a per-child dashboard that summarizes activity, skills practiced,
games completed, and world progress for each child profile, derived only from the on-device
progression store, the child profiles, and the bundled content pack.

#### Scenario: Dashboard shows each child with their totals
- **WHEN** a parent opens the parent area with child profiles present
- **THEN** each child profile shows a dashboard section with total sessions/XP/stars, played
  games, skills practiced, and world placements

#### Scenario: No child profiles keeps a clear empty state
- **WHEN** no child profiles exist
- **THEN** the dashboard area shows a message directing the parent to add a child profile rather
  than rendering empty cards

#### Scenario: No activity yet is shown explicitly
- **WHEN** a child profile exists but has no recorded sessions
- **THEN** that child's dashboard shows an explicit "no activity yet" state with zeroed totals

### Requirement: Bounded session log for recent activity and trends
The system SHALL record completed sessions in a bounded on-device log (last 20) with minimal fields
(`gameId`, `gameName`, `stars`, `xp`, `completedAt`) so recent activity and seven-day trends are
data-driven, and SHALL keep the stored progression shape additive and compatible with existing
payloads.

#### Scenario: Recent sessions are listed newest first
- **WHEN** sessions have been recorded for a child
- **THEN** the dashboard lists recent sessions (newest first) with the game name, stars, and XP

#### Scenario: The log stays bounded
- **WHEN** more than 20 sessions are recorded
- **THEN** only the most recent 20 are retained

#### Scenario: Older or missing session payloads hydrate safely
- **WHEN** a persisted payload has no `sessions` field or a malformed one
- **THEN** the child's session log defaults to an empty list and no crash occurs

### Requirement: Seven-day trends
The system SHALL derive a last-seven-day activity trend from the session log (sessions and XP per
day) so a parent can see whether play is recent, regular, or stale.

#### Scenario: Trend buckets cover the trailing seven days
- **WHEN** a child has sessions within the last seven days
- **THEN** each day in the trailing window shows its session count and XP, older sessions excluded

### Requirement: Deterministic recommendations
The system SHALL provide deterministic, capped recommendations of "what to try next" derived from
progression and the pack — the first never-played game, the least-practiced skill, and the next
uncompleted level per game — without AI or paid services.

#### Scenario: Recommendations stay deterministic and deduplicated
- **WHEN** deriving recommendations for a child
- **THEN** up to three stable, deduplicated suggestions are returned with no randomness

#### Scenario: Completed children show a satisfied state
- **WHEN** every game is played, every skill practiced, and every level completed
- **THEN** the recommendations section shows a "staying strong" style message instead of invented
  suggestions

### Requirement: Read-only dashboard behind the parent gate
The dashboard SHALL render only inside the gated parent area, SHALL NOT modify any child's
progression or preferences, and SHALL preserve existing account controls (sign out).

#### Scenario: Dashboard changes nothing
- **WHEN** any dashboard section is rendered
- **THEN** no progression, preference, or profile is written and no Firestore mutation occurs

#### Scenario: Sign out remains available
- **WHEN** a parent opens the parent area
- **THEN** the existing sign-out control remains available