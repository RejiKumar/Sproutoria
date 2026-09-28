## Purpose

Adds Gemini-powered question **authoring** to the existing Stage 14 content pipeline: a Node-only
generation tool that returns strictly-schema'd JSON, validates every question locally against the
Stage 04 content rules, and emits pack fragments that the existing publish CLI ships. Gemini is never a
runtime dependency of the app.

## ADDED Requirements

### Requirement: Question generation is an offline authoring tool, never a runtime dependency

WonderSprout SHALL expose Gemini question generation as a Node-only CLI (npm script
`content:generate`) whose implementation lives outside every app import path. No module under `app/`
or any runtime `src/` path may import the generation code, gameplay SHALL NOT call Gemini, and the
app SHALL work unchanged when no API key is configured.

#### Scenario: Gameplay never depends on Gemini

- **WHEN** a child plays a session
- **THEN** every question comes from the validated `ContentPack` via the `src/data` facade, with no
  network call and no reference to the generation tooling

#### Scenario: The app bundle cannot reach the generation tool

- **WHEN** the generation module is inspected for imports from `app/` and runtime `src/` code
- **THEN** no such import exists (asserted by a test)

### Requirement: The Gemini API key never enters the React Native app

Generation SHALL read the key from the `GEMINI_API_KEY` environment variable at the Node script layer
only. The variable SHALL NOT use the `EXPO_PUBLIC_` prefix, SHALL be documented in `.env.example` with a
placeholder only, SHALL be git-ignored in real `.env` files, and the security audit SHALL fail if a
populated `GEMINI_API_KEY` is committed anywhere.

#### Scenario: A real key committed outside the placeholder file fails the audit

- **WHEN** a tracked file contains `GEMINI_API_KEY` with a non-placeholder value
- **THEN** `npm run security:check` exits non-zero and names the file and line

#### Scenario: No key configured is a clear, non-crashing failure

- **WHEN** `content:generate` runs without `GEMINI_API_KEY`
- **THEN** it prints a setup message, writes no file, and exits non-zero

### Requirement: Generation requests are bounded, structured, and carry no child data

The tool SHALL request one bounded batch per invocation with a JSON `responseSchema` and
`responseMimeType: application/json`, using a lightweight configurable model. Requests SHALL contain
only authoring parameters — skill, game, age band, difficulty, level, question kind, and count — and
SHALL NOT include a child nickname, child id, progress, analytics, device identifiers, or any other
personal data. Count SHALL be capped.

#### Scenario: The request contains only authoring parameters

- **WHEN** a generation request is built
- **THEN** its body contains only the generation parameters, and no profile/progress/device field can
  be included by construction

#### Scenario: An oversized request is refused

- **WHEN** a count above the supported maximum is requested
- **THEN** the tool refuses before any network call

### Requirement: Generated questions use the existing content vocabulary

Generated questions SHALL use the existing `QuestionKind` values and the existing game ids/levels, and
SHALL validate as `QuestionDefinition` entries. The tool SHALL NOT introduce new question types.

#### Scenario: A valid batch converts to content definitions

- **WHEN** the model returns questions for a known game and level
- **THEN** they convert to `QuestionDefinition` values referencing that game and level

### Requirement: Every generated question is validated locally before acceptance

Generation SHALL validate each returned question: parseable JSON, required fields present, known
question kind, known game, level within range, known age band, non-empty strings, prompt length within
bounds, options present and within the minimum/maximum count for the kind when the kind requires
options, no duplicate options, a correct answer that exists in the options when applicable, valid
difficulty, and no duplicate question ids. Any failure SHALL reject that question with a reported
reason, produce no publishable output, and never be silently accepted or repaired.

#### Scenario: A valid response is accepted

- **WHEN** the model returns well-formed questions for a valid game/level
- **THEN** every question validates and the batch reports `ok` with the accepted questions

#### Scenario: Malformed JSON is rejected

- **WHEN** the response body is not valid JSON
- **THEN** the result reports `ok: false` with an `invalid_json` reason and no questions

#### Scenario: Missing fields are rejected

- **WHEN** a question omits its prompt
- **THEN** it is rejected with a `missing_field` reason naming the field

#### Scenario: An invalid option set is rejected

- **WHEN** a pick-one question has one option, or has duplicate options
- **THEN** it is rejected with an option-count or duplicate-option reason

#### Scenario: A correct answer outside the options is rejected

- **WHEN** `correctAnswer` is not one of `options`
- **THEN** the question is rejected with a `correct_answer_not_in_options` reason

#### Scenario: Duplicate question ids are rejected

- **WHEN** two returned questions share an id
- **THEN** the later duplicate is rejected with a `duplicate_id` reason

#### Scenario: An out-of-range level or age band is rejected

- **WHEN** a question declares a level below 1, above the supported maximum, or an unsupported age band
- **THEN** it is rejected with an `invalid_level` or `invalid_age_band` reason

#### Scenario: Rejected questions never reach a pack

- **WHEN** any question in a batch is rejected
- **THEN** the CLI writes no output file and exits non-zero, listing each rejected question and reason

### Requirement: API failures are surfaced, not retried silently

Generation SHALL distinguish transport/API failure, rate limit/quota exhaustion, an empty response, and a
safety-blocked response, returning a typed failure code with a message. It SHALL NOT retry
automatically or emit partial content as if it succeeded.

#### Scenario: A rate-limited call is reported

- **WHEN** the API responds with HTTP 429
- **THEN** the result reports a `rate_limited` failure with the API message and no questions

#### Scenario: A server error is reported

- **WHEN** the API responds with HTTP 5xx
- **THEN** the result reports an `api_error` failure and no questions

#### Scenario: An empty response is reported

- **WHEN** the API responds successfully with no candidate text
- **THEN** the result reports an `empty_response` failure

#### Scenario: A missing or invalid key is reported

- **WHEN** the API responds 400/401/403
- **THEN** the result reports an `invalid_api_key` failure

### Requirement: Generated content flows through the existing publish pipeline

Generated output SHALL be written as content-pack JSON and shipped with the existing
`content:publish` command, so the same validation, checksum, version bump, and Firestore aggregate
document rules apply. Generation SHALL NOT write the bundled pack, talk to Firestore, or bypass
`validateContentPack`.

#### Scenario: Generated questions are publishable

- **WHEN** generated questions are written to a file and passed to `content:publish`
- **THEN** the pack validates and the aggregate document is produced exactly as for authored content

#### Scenario: A generated fragment is merged without breaking existing content

- **WHEN** generated questions are merged into the bundled pack
- **THEN** every previously existing question id remains present and the pack still validates
