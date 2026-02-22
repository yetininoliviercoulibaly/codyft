# Story 2.1: YAML Task Parser (Sleep Queue MVP)

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want to define a coding task in a structured YAML file,
So that the runner can parse it into a `SleepTask` and know what to execute.

## Acceptance Criteria

1. **Given** a YAML file contains a task with fields: `type`, `description`, `repo`, `branch_name`, and optional config overrides
   **When** the Sleep Queue parser reads the file
   **Then** it produces a valid `SleepTask` object with `status: queued`, a generated `id` (format `codyft-YYYY-MM-DD-NNN`), and the specified `repo` and `branch_name`
   **And** the task-level config overrides are stored in `configOverrides` for downstream merging via the 3-level config system (Story 1.2)

2. **Given** the YAML file contains invalid or missing required fields
   **When** the parser attempts to read it
   **Then** it returns a clear validation error specifying which fields are missing or malformed
   **And** no task is queued

3. **Given** a YAML file contains an optional `config` section with task-level overrides
   **When** the parser reads the file
   **Then** the overrides are extracted and stored in `SleepTask.configOverrides` as `Record<string, unknown>`
   **And** they are compatible with the `TaskOverrides` shape from Story 1.2

4. **Given** multiple tasks are parsed on the same day
   **When** the parser generates IDs
   **Then** each task gets a unique sequential suffix (`codyft-2026-02-20-001`, `codyft-2026-02-20-002`, etc.)

## Tasks / Subtasks

- [x] Task 1: Define YAML task file schema and types (AC: #1, #3)
  - [x]1.1: Create `src/sleep-queue/types.ts` with `RawTaskInput` interface — the shape of a single task entry in the YAML file before validation: `{ type?: unknown; description?: unknown; repo?: unknown; branch_name?: unknown; config?: unknown }`
  - [x]1.2: Define `ParseResult` type: `{ ok: true; task: SleepTask } | { ok: false; errors: string[] }` — discriminated union for type-safe error handling
  - [x]1.3: Define `TaskFileSchema` interface — the top-level shape of a task YAML file: `{ task: RawTaskInput }` (single task per file for Phase 0, FR-A1)
  - [x]1.4: Export all types from `src/sleep-queue/types.ts`
  - [x]1.5: **DO NOT** duplicate or re-export `SleepTask`, `TaskType`, `TaskStatus` — import them from `../../types.js`

- [x] Task 2: Implement ID generator (AC: #1, #4)
  - [x]2.1: Create `src/sleep-queue/id-generator.ts` with function `generateTaskId(date?: Date): string`
  - [x]2.2: ID format: `codyft-YYYY-MM-DD-NNN` where NNN is a zero-padded 3-digit counter starting at 001
  - [x]2.3: Use a module-level counter Map keyed by date string (`YYYY-MM-DD`) to track sequential IDs within a single process run
  - [x]2.4: Reset counter if a new date is encountered (new day = counter resets to 001)
  - [x]2.5: **Pure function** — no filesystem I/O, no async. Uses `Date` for current date, accepts optional `Date` param for testing
  - [x]2.6: Zero-pad with `String(counter).padStart(3, '0')`

- [x] Task 3: Implement YAML file reader (AC: #1, #2)
  - [x]3.1: In `src/sleep-queue/parser.ts`, implement `readTaskFile(filePath: string): TaskFileSchema` — synchronous, reads and parses YAML
  - [x]3.2: Use existing `yaml` v2.8.2 dependency (`import { parse } from 'yaml'`) — already installed (Story 1.2)
  - [x]3.3: Use `readFileSync(filePath, 'utf-8')` for file reading (sync is correct for MVP — 1 task/night)
  - [x]3.4: Wrap in try/catch: throw clear error if file not found (`ENOENT`) or YAML is malformed (parse error)
  - [x]3.5: Validate that parsed result has a `task` key at top level; throw if missing

- [x] Task 4: Implement field validation (AC: #2)
  - [x]4.1: Implement `validateTaskInput(raw: RawTaskInput): string[]` — returns array of validation error strings (empty = valid)
  - [x]4.2: Required field validation — `description` (non-empty string), `repo` (non-empty string), `branch_name` (non-empty string)
  - [x]4.3: `type` validation — must be `'implement'` or `'review-only'` (matches `TaskType` from `types.ts`). Default to `'implement'` if not specified (MVP convenience)
  - [x]4.4: `branch_name` format validation — must match pattern `/^(?!\.)(?!\/)(?!.*\.\.)(?!.*\/\/)[a-zA-Z0-9._\/-]+(?<!\.)(?<!\/)$/` (valid git branch name characters; rejects `..`, `//`, leading/trailing `/` or `.`). Error message: `"branch_name contains invalid characters: <value>"`
  - [x]4.5: `repo` format validation — must look like a valid repo reference (contains `/`, e.g. `owner/repo` or full URL). Error message: `"repo must be in 'owner/repo' or URL format: <value>"`
  - [x]4.6: `config` validation — if present, must be a plain object (not array, not string). Error message: `"config must be an object if specified"`
  - [x]4.7: Each error string clearly identifies the field and the problem, e.g. `"Missing required field: description"`
  - [x]4.8: Collect ALL errors before returning (don't stop at first error)

- [x] Task 5: Implement parseTask — main entry point (AC: #1, #2, #3, #4)
  - [x]5.1: Implement `parseTaskFile(filePath: string): ParseResult` — the public API of the parser
  - [x]5.2: Orchestration: call `readTaskFile()` → `validateTaskInput()` → `generateTaskId()` → build `SleepTask`
  - [x]5.3: On validation errors, return `{ ok: false, errors: [...] }`
  - [x]5.4: On success, return `{ ok: true, task: { id, type, description, repo, branch_name, status: 'queued', configOverrides } }`
  - [x]5.5: `configOverrides` is `raw.config as Record<string, unknown>` if present, `undefined` if absent
  - [x]5.6: Wrap file read in try/catch — if file read fails, return `{ ok: false, errors: ['Failed to read task file: <message>'] }`
  - [x]5.7: Export `parseTaskFile` as the primary public API from `src/sleep-queue/parser.ts`
  - [x]5.8: Also export `validateTaskInput` and `readTaskFile` for testing (named exports, not default)

- [x] Task 6: Write unit tests (AC: #1, #2, #3, #4)
  - [x]6.1: Create `src/sleep-queue/parser.test.ts` using `node:test` and `node:assert` (project standard from Story 1.2)
  - [x]6.2: Test: valid YAML with all fields → returns `{ ok: true }` with correct `SleepTask` (status: queued, generated id)
  - [x]6.3: Test: valid YAML with `config` overrides → `configOverrides` populated
  - [x]6.4: Test: valid YAML without `type` field → defaults to `'implement'`
  - [x]6.5: Test: missing required `description` → returns `{ ok: false }` with error mentioning `description`
  - [x]6.6: Test: missing required `repo` → returns error
  - [x]6.7: Test: missing required `branch_name` → returns error
  - [x]6.8: Test: multiple missing fields → all errors collected in single response
  - [x]6.9: Test: invalid `type` value (e.g. `'deploy'`) → returns error
  - [x]6.10: Test: invalid `branch_name` format (e.g. contains spaces) → returns error
  - [x]6.11: Test: file not found → returns error with path info
  - [x]6.12: Test: malformed YAML (syntax error) → returns error
  - [x]6.13: Test: YAML missing top-level `task` key → returns error
  - [x]6.14: Test: `generateTaskId()` produces sequential IDs within same date
  - [x]6.15: Test: `generateTaskId()` resets counter for new date
  - [x]6.16: Use `writeFileSync` to create temp YAML fixtures in test `before()` hooks; clean up in `after()`. Use `node:os` `tmpdir()` for temp path
  - [x]6.17: Build first (`npm run build`), then run `npm test`. All tests must pass

- [x] Task 7: Integrate with CLI entry point (AC: #1)
  - [x]7.1: In `src/cli.ts`, update the `run` command to accept `--file <path>` option (already has placeholder from Story 1.1)
  - [x]7.2: When `--file` is provided, call `parseTaskFile(filePath)` and print the result (JSON stringify for now)
  - [x]7.3: On parse error, print errors to stderr and exit with code 1
  - [x]7.4: On success, print the `SleepTask` object to stdout (structured output for downstream consumption)
  - [x]7.5: Import `parseTaskFile` from `./sleep-queue/parser.js` (note `.js` extension for ESM)

## Dev Notes

- **YAML library**: Use the existing `yaml` v2.8.2 package (already installed in Story 1.2). Import as `import { parse } from 'yaml'`. Do NOT install `js-yaml` or any other YAML parser.
- **SleepTask interface**: Import from `../types.js` — already defined in Story 1.3. Do NOT redefine or duplicate.
- **Config integration**: The parser stores `configOverrides` as `Record<string, unknown>` on the `SleepTask`. The actual config merge (via `resolveConfig()` from `config/loader.ts`) happens downstream in the orchestrator (Story 2.4+), NOT in the parser. The parser's job is extraction, not resolution.
- **Phase 0 constraint**: 1 task per YAML file (FR-A1). The `TaskFileSchema` expects `{ task: {...} }`, not an array. Multi-task queue comes in Epic 6 (Story 6.2).
- **Error handling pattern**: Use discriminated union `ParseResult` (`ok: true | false`) instead of throwing. This follows the project convention of explicit error propagation for expected failures. Only throw for truly unexpected errors (e.g., filesystem crash).
- **Testing**: Node.js built-in test runner (`node:test` + `node:assert`). Tests compile to JS then run via `npm test` (`node --test dist/**/*.test.js`). Write temp YAML files in OS tmpdir for integration tests.
- **Naming**: kebab-case filenames, camelCase functions, PascalCase interfaces/types. Consistent with Story 1.1–1.3.

### YAML Task File Format (MVP)

```yaml
# Example: task.yml
task:
  type: implement          # 'implement' | 'review-only' (default: implement)
  description: "Add user authentication with JWT tokens"
  repo: "owner/my-project"
  branch_name: "feature/auth-jwt"
  config:                  # Optional: task-level config overrides
    autonomy: conservative
    limits:
      max_duration_hours: 2
```

### Project Structure Notes

- `src/sleep-queue/parser.ts` — Replace stub `export {}` with full parser implementation
- `src/sleep-queue/types.ts` — NEW file for parser-specific types (`RawTaskInput`, `ParseResult`, `TaskFileSchema`)
- `src/sleep-queue/id-generator.ts` — NEW file for ID generation logic (separated for testability)
- `src/sleep-queue/parser.test.ts` — NEW file for unit tests
- `src/types.ts` — Existing, DO NOT MODIFY. Import `SleepTask`, `TaskType`, `TaskStatus` from here
- `src/config/types.ts` — Existing, read-only reference. `configOverrides` must be compatible with `TaskOverrides` shape
- `src/config/loader.ts` — Existing, NOT called by parser. Downstream integration only
- `src/cli.ts` — Existing, minor modification to wire `--file` to `parseTaskFile()`

### References

- [Source: docs/planning-artifacts/epics.md#Story 2.1] — AC definition and epic context
- [Source: docs/planning-artifacts/architecture.md#Pilier A - Sleep Queue] — Parser role in architecture
- [Source: docs/planning-artifacts/prd.md#FR-A1] — 1 task/night Phase 0 constraint
- [Source: runner/src/types.ts] — `SleepTask`, `TaskType`, `TaskStatus` interfaces
- [Source: runner/src/config/types.ts] — `TaskOverrides`, `ResolvedTaskConfig` interfaces
- [Source: runner/src/config/loader.ts] — `resolveConfig()` for downstream config merge
- [Source: docs/implementation-artifacts/1-2-configuration-system-3-level-inheritance.md] — Config system and `yaml` package usage
- [Source: docs/implementation-artifacts/1-3-agnostic-abstractions-agentrunner-adapters-modes.md] — Shared domain types

## Dev Agent Record

### Agent Model Used

Claude Opus 4 (via Claude Code)

### Debug Log References

N/A — clean implementation, no debugging required.

### Completion Notes List

- Task 1: Created `types.ts` with `RawTaskInput`, `ParseResult` (discriminated union), and `TaskFileSchema`. Imports `SleepTask` from `../types.js` (no duplication).
- Task 2: Created `id-generator.ts` with `generateTaskId(date?)` using module-level Map counter keyed by date string. Format: `codyft-YYYY-MM-DD-NNN`. Includes `resetCounters()` for testing.
- Task 3: Implemented `readTaskFile()` in `parser.ts` — sync read + YAML parse with specific error messages for ENOENT, malformed YAML, and missing `task` key.
- Task 4: Implemented `validateTaskInput()` — validates description, repo (contains `/`), branch_name (regex pattern), type (implement/review-only), config (plain object). Collects ALL errors.
- Task 5: Implemented `parseTaskFile()` — orchestrates readTaskFile → validateTaskInput → generateTaskId → SleepTask. Returns `ParseResult` discriminated union. Defaults type to `implement`.
- Task 6: Created 28 unit tests (8 added in code review) covering all ACs: valid parsing, config overrides, type default, missing fields, multiple errors, invalid type, invalid branch_name (spaces, `..`, leading/trailing `/`, `//`), file not found, malformed YAML, missing task key, task-value-not-object guard, sequential IDs, date reset, repo format, array config rejection.
- Task 7: Updated `cli.ts` — when `--file` is provided, calls `parseTaskFile()`, prints JSON to stdout on success, errors to stderr with exit code 1.

### Change Log

| Date       | Change | Reason |
|------------|--------|--------|
| 2026-02-21 | Implemented YAML task parser with types, ID generator, validation, and CLI integration | Story 2.1 — Tasks 1-7 |
| 2026-02-21 | Code Review #1 fixes: H1 lifecycle docs for id-generator state, M1 type guard on task value in readTaskFile, M2 tightened branch_name regex (rejects `..`, `//`, leading/trailing `/`/`.`), M3 scoped TEST_DIR per describe block, M4 process.exit(1) in CLI. Added 8 new tests (88 total). | Code Review #1 adversarial findings |
| 2026-02-21 | Code Review #2 fixes: M1 TEST_ROOT cleanup after all tests, M2 story task 4.4 regex docs aligned with implementation, M3 reverted process.exit(1) back to process.exitCode for testability, L1 fixed misleading 'Pure function' JSDoc. | Code Review #2 adversarial findings |

### File List

| File | Action | Description |
|------|--------|-------------|
| `runner/src/sleep-queue/types.ts` | Created | Parser-specific types: RawTaskInput, ParseResult, TaskFileSchema |
| `runner/src/sleep-queue/id-generator.ts` | Created | Sequential ID generator (codyft-YYYY-MM-DD-NNN format) |
| `runner/src/sleep-queue/parser.ts` | Modified | Full parser implementation: readTaskFile, validateTaskInput, parseTaskFile |
| `runner/src/sleep-queue/parser.test.ts` | Created | 28 unit tests covering all 4 ACs (8 regression tests added in code review) |
| `runner/src/cli.ts` | Modified | Added --file integration with parseTaskFile |
