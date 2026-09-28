## Purpose

Fixes the global answer-button layout defect: long answer text is currently truncated and, in
combination with the gameplay grid's percentage-width cells and an unshrinkable row, can crash
gameplay. Answer options must always be fully readable, for every game kind, at every text length and
screen size.

## ADDED Requirements

### Requirement: Answer options are never truncated

An answer option SHALL always display its full label. Truncation with an ellipsis SHALL NOT be used to
fit answer text, and the component SHALL NOT impose a fixed line limit on the answer label.

#### Scenario: A long answer shows in full

- **WHEN** an answer option's label is long enough to wrap onto several lines
- **THEN** the option grows to show every character, with no ellipsis and no cut-off text

#### Scenario: Short answers are unchanged

- **WHEN** an answer option's label is short
- **THEN** it renders exactly as before, at the same minimum height

### Requirement: Answer options grow to fit their content

The answer tile SHALL size itself to its wrapped content rather than to a fixed line count, and SHALL
keep a comfortable touch target in both its minimum height and its minimum width.

#### Scenario: A very long answer keeps a usable tile

- **WHEN** an answer option wraps to many lines
- **THEN** the tile is at least as tall as the content plus padding, and its touch target is at least
  the minimum height

#### Scenario: Options remain balanced in a row

- **WHEN** options of very different lengths share a row
- **THEN** each tile keeps its own content height, with the shorter tile not stretched to the longer
  one unless alignment requires it

### Requirement: The answer grid never overflows its container

The grid SHALL lay out cells from the available width using shrinkable, flexible cells, and SHALL NOT
use fixed-percentage widths that can exceed the row, so no option can push a row wider than the
container or past the screen edge.

#### Scenario: A long option cannot widen a row

- **WHEN** one option in a row has a much longer label than the other
- **THEN** both cells stay within the row width and the row does not overflow the screen

#### Scenario: Many options stack correctly

- **WHEN** a question has more than four options
- **THEN** every option is laid out within the container, reachable and fully readable

### Requirement: The fix applies to every game kind

The answer option and its grid are shared, so the behaviour SHALL hold for every question kind the
engine supports, with no per-kind branch.

#### Scenario: Every kind renders readable options

- **WHEN** each supported question kind renders a long option
- **THEN** it is fully readable using the same shared components

### Requirement: Long and short answer text is covered by tests

Automated tests SHALL assert that a short option, a long multi-line option, and a long option among
several options each render their full text with no truncation and within the container.

#### Scenario: The regression is locked by tests

- **WHEN** the answer rendering tests run
- **THEN** a long option's full label is present in the rendered output and the number of layout
  truncation props on the answer label is zero
