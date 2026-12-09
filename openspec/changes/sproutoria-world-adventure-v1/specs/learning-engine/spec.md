## Purpose

Adaptivity in Sproutoria is deterministic arithmetic over authored learning metadata, not a model. This
capability specifies skill-level mastery, mistake patterns, targeted review, and the "why?" feedback that
turns a correct answer into understanding. It **extends** the existing adaptive-difficulty seam rather
than replacing it, and it preserves that seam's determinism guarantee.

## ADDED Requirements

### Requirement: Mastery is computed per subskill deterministically

Mastery SHALL be computed by a pure function of the content pack, the child's persisted progression, and
a skill or subskill id. Identical inputs SHALL always produce identical mastery, and the computation
SHALL NOT call a network service or use randomness. Where subskills are not authored, mastery SHALL fall
back to whole-level outcomes.

#### Scenario: Mastery is deterministic
- **WHEN** mastery is computed twice for the same child, pack, and skill
- **THEN** both results are identical

#### Scenario: Unauthored subskills fall back
- **WHEN** a skill declares no subskills
- **THEN** mastery is computed from that skill's level outcomes

#### Scenario: Mastery is explainable
- **WHEN** mastery is computed for a skill
- **THEN** the result includes the reasons or components it was derived from

### Requirement: Mistake patterns drive targeted review

The learning engine SHALL group a child's wrong answers by authored misconception tag and SHALL select
recovery content for the tags the child has actually demonstrated. Review selection SHALL be deterministic
and SHALL prefer content tagged for a demonstrated misconception over untargeted content of the same
level.

#### Scenario: Demonstrated misconception is targeted
- **WHEN** a child has made a mistake tagged with a misconception
- **THEN** review selection prefers content tagged with that misconception

#### Scenario: No demonstrated misconception
- **WHEN** a child has no tagged mistakes
- **THEN** review selection returns untargeted recovery content or none, and never invents a tag

#### Scenario: Selection is stable
- **WHEN** review selection runs for the same inputs twice
- **THEN** the same content is selected

### Requirement: Correct answers are followed by a why

After a correct answer the child SHALL be offered a short explanation of the reasoning or principle
behind it, in child-facing language, and that explanation SHALL be authored content rather than generated
at runtime. The explanation SHALL be reachable without leaving the current screen and SHALL be
dismissible.

#### Scenario: Explanation is available after a correct answer
- **WHEN** a child answers a question correctly
- **THEN** an explanation of why that answer is correct is available on the same screen

#### Scenario: Explanations are authored, not generated
- **WHEN** an explanation is shown
- **THEN** it is read from validated content and no model or network call produced it

#### Scenario: The explanation is optional
- **WHEN** the child dismisses the explanation
- **THEN** the child can continue without it and progress is unaffected

### Requirement: Difficulty adaptation stays within the level gate

Any difficulty adjustment SHALL propose a level that is accessible under the existing level gate. The
learning engine SHALL NOT unlock, bypass, or select a `locked` or `gated` level as a result of adapting
difficulty.

#### Scenario: Adaptation never selects an inaccessible level
- **WHEN** the learning engine proposes a level for review or practice
- **THEN** the proposed level's access is not `locked` and not `gated`

#### Scenario: Adaptation does not change access
- **WHEN** the learning engine runs
- **THEN** it does not alter the child's level access states
