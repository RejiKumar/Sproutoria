## Purpose

The product the child sees is named **Sproutoria**, not WonderSprout, and every user-visible name comes
from one token source so the brand can be changed in one place. This capability covers the visible brand
and, equally importantly, defines which identifiers deliberately do **not** change.

## ADDED Requirements

### Requirement: The visible product name is Sproutoria

Every child-facing and parent-facing surface SHALL present the product name as `Sproutoria` and SHALL
read that value from a single exported brand source. The tagline SHALL be `Learn. Explore. Create. Grow.`

#### Scenario: App name renders from the brand source
- **WHEN** any screen renders the product name
- **THEN** the text is the value exported by the brand source and no screen hard-codes a different name

#### Scenario: Tagline is available and consistent
- **WHEN** a surface that supports a tagline renders
- **THEN** it uses the tagline value from the brand source

### Requirement: Internal identifiers remain stable across the rebrand

The Android application package, the Firebase project identifier, and the persisted storage key prefix
SHALL NOT change as part of the rebrand. A rename of any of them SHALL be treated as a separate change
with an explicit data-migration plan.

#### Scenario: Package identifier is unchanged
- **WHEN** the rebrand is applied
- **THEN** the Android package remains `com.wondersprout.app`

#### Scenario: Storage prefix is unchanged
- **WHEN** the rebrand is applied
- **THEN** persisted storage keys retain their existing `wondersprout/` prefix so existing local data keeps hydrating

#### Scenario: Renaming an identifier requires its own change
- **WHEN** a proposal would rename the package identifier, the Firebase project, or the storage prefix
- **THEN** it is rejected as out of scope for brand work and must be proposed separately

### Requirement: New Sproutoria code uses Sproutoria naming without renaming history

New modules, screens, and identifiers created for Sproutoria SHALL use Sproutoria naming. Existing
modules, historical OpenSpec changes, and documentation filenames SHALL keep their existing names and
SHALL NOT be retroactively renamed.

#### Scenario: New module uses Sproutoria naming
- **WHEN** a module is created for the world, adventure, learning, or creation capabilities
- **THEN** its file and exported identifiers use Sproutoria naming

#### Scenario: Historical change is not renamed
- **WHEN** the rebrand is applied
- **THEN** existing change directories, `README.md`, and `AGENTS.md` keep their existing filenames
