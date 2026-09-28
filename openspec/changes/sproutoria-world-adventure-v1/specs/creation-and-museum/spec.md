## Purpose

Create and Grow are the halves of the Sproutoria loop that learning alone cannot supply. This capability
specifies Wonder Workshop creation, the Knowledge Museum of earned artifacts, parent-confirmed
real-world quests, and a structured non-AI Teach Sprout. It is the only capability in this change that
introduces new persistence, so it also states exactly what is stored and who can see it.

## ADDED Requirements

### Requirement: Creations are authored by the child and persisted on-device

A creation SHALL be created in-app, persisted on-device, and scoped to the child who made it. A creation
SHALL record its kind, the pack and level it was made from, and the child's own input. Creation SHALL be
deterministic in storage and SHALL hydrate defensively so a malformed stored creation is discarded
rather than crashing a surface.

#### Scenario: A creation is saved and scoped
- **WHEN** a child saves a creation
- **THEN** it is persisted and readable only for that child

#### Scenario: Malformed stored data is discarded
- **WHEN** a stored creation cannot be parsed
- **THEN** it is discarded and the surface renders without it

#### Scenario: Creations need no network
- **WHEN** a child creates and saves
- **THEN** the operation succeeds with no network call

### Requirement: Earned knowledge becomes a museum artifact

Completing authored content SHALL be able to grant a knowledge artifact, and artifacts SHALL accumulate
into a Knowledge Museum the child can browse. Artifacts SHALL be derived from persisted progression and
declared rewards, SHALL be idempotent so the same artifact is never granted twice, and SHALL be
navigable without loading every artifact's detail at once.

#### Scenario: Artifact is granted once
- **WHEN** the same completion is submitted twice
- **THEN** the artifact appears once in the museum

#### Scenario: Museum derives from progression
- **WHEN** the museum renders
- **THEN** its contents follow from the child's persisted collected rewards

#### Scenario: Museum browses at scale
- **WHEN** a child has many artifacts
- **THEN** the museum lists them through a bounded, paginated or sectioned list rather than rendering
  every detail at once

### Requirement: Real-world quests require parent confirmation

A quest SHALL be a real-world task a child completes outside the app. A quest SHALL be completable only
after a parent confirms it, and confirmation SHALL be the only path to crediting the quest's rewards. A
quest's content SHALL pass the existing child-safety review, and quest copy SHALL contain no
monetization or purchasing language.

#### Scenario: Child request needs confirmation
- **WHEN** a child marks a quest done
- **THEN** the quest is recorded as awaiting parent confirmation and no reward is granted

#### Scenario: Parent confirmation grants the reward
- **WHEN** a parent confirms a pending quest
- **THEN** the quest's declared rewards are granted exactly once

#### Scenario: Quest copy is safe
- **WHEN** quest content is validated
- **THEN** it contains no external URL, monetization language, or term rejected by the child-safety review

### Requirement: Teach Sprout is structured and never generated at runtime

Teach Sprout SHALL guide a child through teaching a concept back using a fixed, authored sequence of
prompts. It SHALL NOT call a model, SHALL NOT transmit the child's words anywhere, and SHALL record only
that the child completed the prompts.

#### Scenario: Teach Sprout runs offline
- **WHEN** a child uses Teach Sprout
- **THEN** it runs with no network call and no model invocation

#### Scenario: Only completion is recorded
- **WHEN** a child finishes the authored prompt sequence
- **THEN** the stored record contains the completion and its context, not the child's spoken or typed words
