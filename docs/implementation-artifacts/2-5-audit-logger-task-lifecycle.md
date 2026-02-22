# Story 2.5: Audit Logger & Task Lifecycle

Status: ready-for-dev

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want all task execution events logged to a local file before any network operation,
So that I have a tamper-proof audit trail even if the network fails.

## Acceptance Criteria

1. **Given** a task transitions to any status (`queued`, `running`, `success`, `partial`, `failed`, `skipped`)
   **When** the audit logger records the event
   **Then** it writes to `.codyft/run.log` BEFORE any network send (webhook, notification)
   **And** each log entry includes: timestamp (ISO 8601), task ID, status, duration, token count, cost estimate, and error details if applicable

2. **Given** the log entry contains sensitive data (API keys, tokens)
   **When** the audit logger formats the entry
   **Then** all secrets are masked as `***`
   **And** the log file uses append-only mode (no overwrite of previous entries)

3. **Given** the `.codyft/` directory does not exist
   **When** the audit logger initializes
   **Then** it creates the directory and the `run.log` file
   **And** logs the initialization event

4. **Given** the orchestrator completes a task execution (Story 2.4)
   **When** the audit logger wraps the execution lifecycle
   **Then** it logs: `task_queued`, `task_running`, `task_success`/`task_failed`/`task_partial`, and `task_cleanup`
   **And** each event is written synchronously before the next pipeline step

## Tasks / Subtasks

- [ ] Task 1: Define audit logger types (AC: #1, #4)
  - [ ] 1.1: Create `src/logger/audit-logger-types.ts` with:
    - `AuditEventType` type literal union: `'task_queued' | 'task_running' | 'task_success' | 'task_partial' | 'task_failed' | 'task_skipped' | 'task_cleanup' | 'logger_init' | 'force_stop'`
    - `AuditLogEntry` interface: `{ timestamp: string; eventType: AuditEventType; taskId: string; taskType?: TaskType; status?: TaskStatus; durationMs?: number; tokenCount?: number; costEstimate?: number; filesChanged?: number; error?: string; details?: string }`
  - [ ] 1.2: Import `TaskType`, `TaskStatus` from `../types.js` — DO NOT duplicate
  - [ ] 1.3: Export all types

- [ ] Task 2: Implement secret masking utility (AC: #2)
  - [ ] 2.1: Implement `maskSecrets(text: string): string` in `src/logger/audit-logger.ts`
  - [ ] 2.2: Build a list of secret env var names to check: `['ANTHROPIC_API_KEY', 'GITHUB_TOKEN', 'OPENCLAW_SECRET']`
  - [ ] 2.3: For each env var, if it exists in `process.env` and is non-empty, replace ALL occurrences of its value in `text` with `***`
  - [ ] 2.4: Also mask any string matching common key patterns: `/sk-ant-[a-zA-Z0-9-]+/g` → `***` (Anthropic key pattern), `/gh[ps]_[a-zA-Z0-9]+/g` → `***` (GitHub token patterns)
  - [ ] 2.5: Return the masked text — this is applied to ALL log content before writing
  - [ ] 2.6: Export `maskSecrets` for use by other modules (cc-runner Story 2.3 can reuse it)

- [ ] Task 3: Implement log file writer (AC: #1, #2, #3)
  - [ ] 3.1: Implement class `AuditLogger` in `src/logger/audit-logger.ts`
  - [ ] 3.2: Constructor: `constructor(logDir?: string)` — defaults to `.codyft` relative to CWD
  - [ ] 3.3: On construction, ensure log directory exists: `fs.mkdirSync(logDir, { recursive: true })`
  - [ ] 3.4: Log file path: `path.join(logDir, 'run.log')`
  - [ ] 3.5: Implement `writeEntry(entry: AuditLogEntry): void` — **synchronous** write
    - Format entry as single-line JSON: `JSON.stringify(entry)`
    - Apply `maskSecrets()` to the JSON string
    - Append to file: `fs.appendFileSync(logPath, maskedJson + '\n', 'utf-8')`
    - **CRITICAL**: Use `appendFileSync` — NEVER `writeFileSync` (append-only, no overwrite)
  - [ ] 3.6: On first write, if file is new, prepend an initialization entry: `{ timestamp, eventType: 'logger_init', taskId: 'system', details: 'Audit logger initialized' }`
  - [ ] 3.7: Handle write errors gracefully: `console.error` the failure but do NOT throw — logging failure must not crash the pipeline

- [ ] Task 4: Implement lifecycle event methods (AC: #1, #4)
  - [ ] 4.1: Implement `logTaskQueued(taskId: string, taskType: TaskType): void`
    - Write entry with `eventType: 'task_queued'`, current ISO timestamp
  - [ ] 4.2: Implement `logTaskRunning(taskId: string): void`
    - Write entry with `eventType: 'task_running'`
  - [ ] 4.3: Implement `logTaskSuccess(taskId: string, data: { durationMs: number; tokenCount: number; costEstimate: number; filesChanged: number }): void`
    - Write entry with `eventType: 'task_success'` and all metrics
  - [ ] 4.4: Implement `logTaskFailed(taskId: string, data: { durationMs: number; error: string; tokenCount?: number; costEstimate?: number }): void`
    - Write entry with `eventType: 'task_failed'` and error details
  - [ ] 4.5: Implement `logTaskPartial(taskId: string, data: { durationMs: number; error: string; tokenCount: number; costEstimate: number; filesChanged: number }): void`
    - Write entry with `eventType: 'task_partial'` — agent succeeded but push failed
  - [ ] 4.6: Implement `logTaskCleanup(taskId: string, data: { cleaned: boolean; error?: string }): void`
    - Write entry with `eventType: 'task_cleanup'`
  - [ ] 4.7: Implement `logForceStop(taskId: string, reason: string): void`
    - Write entry with `eventType: 'force_stop'` — for Story 2.6

- [ ] Task 5: Integrate with orchestrator (AC: #4)
  - [ ] 5.1: In `src/engine/orchestrator.ts`, add `AuditLogger` to `OrchestratorDeps` as an optional dependency: `logger?: AuditLogger`
  - [ ] 5.2: At each pipeline step, call the corresponding log method:
    - Before config resolve: `logger.logTaskQueued(task.id, task.type)`
    - Before agent execution: `logger.logTaskRunning(task.id)`
    - After success: `logger.logTaskSuccess(task.id, { ... })`
    - After failure: `logger.logTaskFailed(task.id, { ... })`
    - After partial: `logger.logTaskPartial(task.id, { ... })`
    - After cleanup: `logger.logTaskCleanup(task.id, { ... })`
  - [ ] 5.3: Guard all logger calls with `if (this.deps.logger)` — logger is optional for backward compatibility with Story 2.4 tests
  - [ ] 5.4: In `src/cli.ts`, instantiate `AuditLogger` and pass to `OrchestratorDeps`
  - [ ] 5.5: **WRITE-BEFORE-NETWORK**: The log write (`appendFileSync`) MUST complete before any network operation (push, webhook, notification). This is guaranteed by the synchronous write in the orchestrator's sequential pipeline

- [ ] Task 6: Write unit tests (AC: #1, #2, #3, #4)
  - [ ] 6.1: Create `src/logger/audit-logger.test.ts` using `node:test` and `node:assert`
  - [ ] 6.2: Test: `maskSecrets()` replaces `ANTHROPIC_API_KEY` value with `***`
  - [ ] 6.3: Test: `maskSecrets()` replaces `GITHUB_TOKEN` value with `***`
  - [ ] 6.4: Test: `maskSecrets()` replaces `sk-ant-*` pattern with `***`
  - [ ] 6.5: Test: `maskSecrets()` replaces `ghp_*` / `ghs_*` patterns with `***`
  - [ ] 6.6: Test: `maskSecrets()` with no secrets set → returns text unchanged
  - [ ] 6.7: Test: `maskSecrets()` with multiple occurrences → all replaced
  - [ ] 6.8: Test: logger creates `.codyft/` directory if it doesn't exist
  - [ ] 6.9: Test: logger creates `run.log` file on first write
  - [ ] 6.10: Test: `logTaskQueued()` writes correct JSON entry to file
  - [ ] 6.11: Test: multiple log entries are appended (not overwritten) — read file and verify multiple lines
  - [ ] 6.12: Test: log entries contain ISO 8601 timestamps
  - [ ] 6.13: Test: `logTaskFailed()` includes error details in entry
  - [ ] 6.14: Test: secret values are masked in log entries (set env var, log text containing its value, verify `***` in file)
  - [ ] 6.15: Test: write error is caught and logged to console (mock `appendFileSync` to throw)
  - [ ] 6.16: Use `node:os` `tmpdir()` for test log directories — clean up in `after()` hooks
  - [ ] 6.17: Build first (`npm run build`), then run `npm test`. All tests must pass

## Dev Notes

- **Synchronous writes**: `appendFileSync` is intentional — not a performance mistake. The audit trail MUST be persisted before any network operation (NFR8: "write-before-network"). In MVP (1 task/night), the microsecond overhead of sync I/O is irrelevant.
- **Append-only**: NEVER use `writeFileSync` on the log file. Always `appendFileSync`. This ensures previous entries are never lost, even if the process crashes mid-write. Each entry is a single line of JSON (JSONL format).
- **JSONL format**: One JSON object per line. This makes the log parseable by standard tools (`jq`, `grep`), streamable, and resistant to partial corruption (a truncated last line doesn't invalidate previous entries).
- **Secret masking**: Applied to the entire serialized JSON string, not to individual fields. This catches secrets that might appear in unexpected fields (e.g., agent output containing a leaked key). Pattern matching (`sk-ant-*`, `ghp_*`) provides defense-in-depth even if the env var name is unknown.
- **Log directory**: `.codyft/` relative to CWD (the project root). This matches the PRD (FR-A25). Add `.codyft/` to `.gitignore` to prevent committing logs.
- **Graceful failure**: The logger MUST NOT crash the pipeline. If `appendFileSync` throws (disk full, permission denied), the error is logged to stderr via `console.error` and execution continues. Losing a log entry is less bad than crashing a successful task.
- **Optional dependency**: The logger is added as an optional field in `OrchestratorDeps` to maintain backward compatibility with Story 2.4 tests that don't inject a logger. All logger calls are guarded with `if (this.deps.logger)`.
- **Reusable `maskSecrets()`**: Exported for use by other modules. The cc-runner (Story 2.3) can reuse it for output sanitization instead of implementing its own.
- **Testing**: Use temp directories for log files. Set `ANTHROPIC_API_KEY` and `GITHUB_TOKEN` env vars in tests to verify masking. Clean up after tests.

### Log Entry Example

```jsonl
{"timestamp":"2026-02-20T23:30:00.000Z","eventType":"logger_init","taskId":"system","details":"Audit logger initialized"}
{"timestamp":"2026-02-20T23:30:01.000Z","eventType":"task_queued","taskId":"codyft-2026-02-20-001","taskType":"implement"}
{"timestamp":"2026-02-20T23:30:02.000Z","eventType":"task_running","taskId":"codyft-2026-02-20-001"}
{"timestamp":"2026-02-21T00:15:42.000Z","eventType":"task_success","taskId":"codyft-2026-02-20-001","durationMs":2740000,"tokenCount":33000,"costEstimate":0.45,"filesChanged":8}
{"timestamp":"2026-02-21T00:15:43.000Z","eventType":"task_cleanup","taskId":"codyft-2026-02-20-001","details":"cleaned: true"}
```

### Project Structure Notes

- `src/logger/audit-logger.ts` — Replace stub `export {}` with `AuditLogger` class + `maskSecrets()` utility
- `src/logger/audit-logger-types.ts` — NEW file for `AuditEventType`, `AuditLogEntry`
- `src/logger/audit-logger.test.ts` — NEW file for unit tests
- `src/engine/orchestrator.ts` — MODIFY: add optional `AuditLogger` to deps, add log calls at each pipeline step
- `src/engine/orchestrator-types.ts` — MODIFY: add `logger?: AuditLogger` to `OrchestratorDeps`
- `src/cli.ts` — MODIFY: instantiate `AuditLogger` and pass to orchestrator deps
- `src/types.ts` — Existing, DO NOT MODIFY

### References

- [Source: docs/planning-artifacts/epics.md#Story 2.5] — AC definition (audit logger, task lifecycle)
- [Source: docs/planning-artifacts/architecture.md#Process & Infrastructure Patterns] — Local runner logs & state, transactional log
- [Source: docs/planning-artifacts/prd.md#FR-A25] — Audit logger local (.codyft/run.log, write-before-network)
- [Source: docs/planning-artifacts/prd.md#NFR8] — Runner MUST persist log to disk BEFORE any network send
- [Source: runner/src/logger/audit-logger.ts] — Existing stub to replace
- [Source: runner/src/types.ts] — `TaskType`, `TaskStatus` for log entries
- [Source: docs/implementation-artifacts/2-4-execution-modes-review-only-implement.md] — Orchestrator pipeline where logger integrates
- [Source: docs/implementation-artifacts/2-3-cc-runner-claude-code-cli-wrapper.md] — cc-runner output sanitization can reuse `maskSecrets()`

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List
