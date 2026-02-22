# Story 3.1: Automated Test Execution (Check Gate MVP)

Status: ready-for-dev

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want the runner to automatically execute my project's test suite after the agent finishes coding,
So that I know the modified code doesn't break existing functionality.

## Acceptance Criteria

1. **Given** an agent has completed execution on a task of type `implement`
   **When** the Check Gate runs
   **Then** it detects the project type and executes the appropriate test command (`npm test`, `dotnet test`, or custom script from config)
   **And** the test results are captured: passed count, failed count, skipped count
   **And** the overall result is `pass` (0 failures) or `fail` (1+ failures)

2. **Given** the project has no test command configured and no detectable test runner
   **When** the Check Gate runs
   **Then** the test check is skipped with a warning logged
   **And** the task proceeds to the next validation step

3. **Given** the test command itself crashes or times out
   **When** the Check Gate handles the error
   **Then** the check result is `fail` with the error details captured
   **And** the task does not proceed to PR creation

## Tasks / Subtasks

- [ ] Task 1: Define Check Gate types (AC: #1, #2, #3)
  - [ ] 1.1: Create `src/engine/check-gate-types.ts` with:
    - `CheckVerdict` type literal union: `'pass' | 'fail' | 'skip'`
    - `TestCounts` interface: `{ passed: number; failed: number; skipped: number; total: number }`
    - `CheckResult` interface: `{ check: string; verdict: CheckVerdict; testCounts?: TestCounts; durationMs: number; output: string; error?: string }`
    - `CheckGateResult` interface: `{ overall: CheckVerdict; checks: CheckResult[]; durationMs: number }`
  - [ ] 1.2: Export all types from the file

- [ ] Task 2: Implement test command detection (AC: #1, #2)
  - [ ] 2.1: In `src/engine/check-gate.ts`, implement `detectTestCommand(workingDirectory: string, resolvedConfig: ResolvedTaskConfig): string | null` — private method
  - [ ] 2.2: Check order for test command detection (first match wins):
    1. **Config explicit**: If `resolvedConfig.required_checks` includes `'tests'` AND there is a custom test command in a future config field — for MVP, skip this (no custom test command field yet, just detection)
    2. **package.json**: If `package.json` exists in `workingDirectory`, read it and check for `scripts.test`. If present AND the value is NOT the npm default `"echo \"Error: no test specified\" && exit 1"`, use `npm test`
    3. **.csproj detection**: If any `*.csproj` file exists in `workingDirectory` (use `fs.readdirSync` + filter), use `dotnet test`
    4. **Makefile**: If `Makefile` exists and contains a `test:` target (simple string search), use `make test`
  - [ ] 2.3: If no test runner detected, return `null` — the caller will produce a `skip` verdict
  - [ ] 2.4: **IMPORTANT**: Do NOT hard-code project-specific paths. Detection runs inside the isolated clone directory (`/tmp/codyft/{task-id}/`), not the project root

- [ ] Task 3: Implement test command executor (AC: #1, #3)
  - [ ] 3.1: In `src/engine/check-gate.ts`, implement `executeTestCommand(command: string, workingDirectory: string, timeoutMs: number): { exitCode: number; stdout: string; stderr: string; timedOut: boolean }` — private method
  - [ ] 3.2: Split `command` into program and args:
    - `'npm test'` → `execFile('npm', ['test'], ...)`
    - `'dotnet test'` → `execFile('dotnet', ['test'], ...)`
    - `'make test'` → `execFile('make', ['test'], ...)`
    - Use `command.split(' ')` — first element is program, rest are args
  - [ ] 3.3: Use `child_process.execFileSync(program, args, { cwd: workingDirectory, encoding: 'utf-8', timeout: timeoutMs, maxBuffer: 5 * 1024 * 1024 })` — 5MB max buffer for test output
  - [ ] 3.4: On Windows, for `npm`: use `npm.cmd` instead of `npm` (Node.js on Windows requires `.cmd` extension for npm). Detect via `process.platform === 'win32'`
  - [ ] 3.5: Capture stdout, stderr, and exit code:
    - `execFileSync` throws on non-zero exit. Catch the error and extract `error.status` (exit code), `error.stdout`, `error.stderr`
    - Exit code 0 = tests passed, non-zero = tests failed (standard convention)
  - [ ] 3.6: On timeout (`error.killed === true` or error code `'ETIMEDOUT'`), return `{ exitCode: -1, stdout, stderr, timedOut: true }`
  - [ ] 3.7: Truncate captured stdout and stderr to 50KB each (preserve last 50KB, discard beginning) — test output can be very large
  - [ ] 3.8: **CRITICAL**: Set environment variable `CI=true` in the subprocess to ensure test runners produce non-interactive output and don't open browsers (Jest, Vitest, etc.)

- [ ] Task 4: Implement test output parser for counts (AC: #1)
  - [ ] 4.1: In `src/engine/check-gate.ts`, implement `parseTestCounts(stdout: string, stderr: string): TestCounts | null` — best-effort parser
  - [ ] 4.2: Attempt to parse common test output patterns (order of priority):
    1. **Node.js built-in test runner** (`node --test`): Look for pattern `# tests <N>`, `# pass <N>`, `# fail <N>`, `# skipped <N>` — this is the project's own test runner format
    2. **Jest/Vitest**: Look for pattern `Tests:\s+(\d+) failed,\s+(\d+) passed,\s+(\d+) total` or `Test Suites:.*\n.*Tests:.*`
    3. **dotnet test**: Look for pattern `Passed!\s+-\s+Failed:\s+(\d+),\s+Passed:\s+(\d+),\s+Skipped:\s+(\d+),\s+Total:\s+(\d+)`
    4. **TAP format**: Look for `# tests <N>`, `# pass <N>`, `# fail <N>` (also covers node:test TAP output)
    5. **Generic**: Look for patterns like `(\d+) passing`, `(\d+) failing`
  - [ ] 4.3: If no recognized pattern found, return `null` — the verdict is still determined by exit code, counts are just enrichment
  - [ ] 4.4: **Do NOT fail** if parsing fails. Test count extraction is best-effort; the exit code is the authoritative signal for pass/fail

- [ ] Task 5: Implement CheckGate class (AC: #1, #2, #3)
  - [ ] 5.1: Replace stub `export {}` in `src/engine/check-gate.ts` with class `CheckGate`
  - [ ] 5.2: Constructor: `constructor()` — no dependencies in MVP (future: inject logger, config)
  - [ ] 5.3: Implement `validate(workingDirectory: string, resolvedConfig: ResolvedTaskConfig): CheckGateResult` — the main entry point
  - [ ] 5.4: Default test timeout: `5 * 60 * 1000` (5 minutes). This is separate from the agent execution timeout (45min). Test suites should complete much faster
  - [ ] 5.5: Implementation flow:
    1. Record start time
    2. Check if `'tests'` is in `resolvedConfig.required_checks` — if NOT present, skip test execution entirely with `{ overall: 'skip', checks: [], durationMs }`. Note: the `required_checks` defaults from Story 1.2's `conservative` preset may include `'tests'` — check the config system
    3. Call `detectTestCommand(workingDirectory, resolvedConfig)` → get command
    4. If command is `null`, create `CheckResult` with `verdict: 'skip'`, warning message: `"No test runner detected — skipping test check"`
    5. If command found, call `executeTestCommand(command, workingDirectory, timeoutMs)`
    6. Parse test counts from output via `parseTestCounts(stdout, stderr)`
    7. Build `CheckResult`:
       - `verdict: 'pass'` if exit code 0
       - `verdict: 'fail'` if exit code non-zero or timedOut
       - Include `testCounts` if parsing succeeded
       - Include combined `output` (stdout + stderr, truncated)
       - Include `error` if failed (failure reason)
    8. Build `CheckGateResult` from all check results
    9. `overall` verdict: `'pass'` if ALL checks pass (or skip), `'fail'` if ANY check fails
  - [ ] 5.6: Wrap entire validate method in try/catch — any uncaught exception results in `{ overall: 'fail', checks: [{ verdict: 'fail', error: message }], durationMs }`
  - [ ] 5.7: Export class: `export { CheckGate }`

- [ ] Task 6: Integrate Check Gate into orchestrator (AC: #1, #2, #3)
  - [ ] 6.1: In `src/engine/orchestrator-types.ts`, add `checkGate?: CheckGate` to `OrchestratorDeps` as optional dependency (backward compatibility with Story 2.4 tests)
  - [ ] 6.2: Add `checkGateResult?: CheckGateResult` to `ExecutionResult` interface
  - [ ] 6.3: In `src/engine/orchestrator.ts`, import `CheckGate` and `CheckGateResult`
  - [ ] 6.4: In the **implement mode** pipeline, insert the Check Gate between agent execution (Step 2) and git commit (Step 3):
    - After `agentRunner.execute()` returns successfully:
    - If `deps.checkGate` is provided:
      - Call `deps.checkGate.validate(workingDirectory, resolvedConfig)`
      - If `checkGateResult.overall === 'fail'`:
        - Call `gitManager.rollback(workingDirectory)` to restore pre-execution state
        - Set task status to `'failed'`
        - Set error to `"Check Gate failed: tests"` with details from check results
        - **SKIP** git commit and push — go directly to cleanup
      - If `checkGateResult.overall === 'pass'` or `'skip'`:
        - Proceed to git commit and push as normal
    - If `deps.checkGate` is NOT provided (backward compat), skip validation entirely
  - [ ] 6.5: Store `checkGateResult` in the `ExecutionResult` for reporting
  - [ ] 6.6: In **review-only mode**, do NOT run the Check Gate — no code was modified, tests are irrelevant
  - [ ] 6.7: Update CLI in `src/cli.ts`:
    - Instantiate `CheckGate` and add to `OrchestratorDeps`
    - In the result summary output, add Check Gate results:
      - If check gate ran: print verdict, test counts (if available), duration
      - If check gate skipped: print "Check Gate: skipped (no tests configured)"
      - If check gate failed: print failure details

- [ ] Task 7: Write unit tests (AC: #1, #2, #3)
  - [ ] 7.1: Create `src/engine/check-gate.test.ts` using `node:test` and `node:assert`
  - [ ] 7.2: Test: `detectTestCommand()` with `package.json` containing `scripts.test: "vitest"` → returns `'npm test'`
  - [ ] 7.3: Test: `detectTestCommand()` with `package.json` containing npm default test script `"echo \"Error: no test specified\" && exit 1"` → returns `null` (skip default)
  - [ ] 7.4: Test: `detectTestCommand()` with `.csproj` file present → returns `'dotnet test'`
  - [ ] 7.5: Test: `detectTestCommand()` with `Makefile` containing `test:` target → returns `'make test'`
  - [ ] 7.6: Test: `detectTestCommand()` with empty directory (no package.json, no .csproj) → returns `null`
  - [ ] 7.7: Test: `parseTestCounts()` with Node.js test runner output (`# tests 10\n# pass 8\n# fail 1\n# skipped 1`) → returns correct counts
  - [ ] 7.8: Test: `parseTestCounts()` with Jest output (`Tests: 2 failed, 5 passed, 7 total`) → returns correct counts
  - [ ] 7.9: Test: `parseTestCounts()` with dotnet test output (`Passed! - Failed: 0, Passed: 12, Skipped: 1, Total: 13`) → returns correct counts
  - [ ] 7.10: Test: `parseTestCounts()` with unrecognized output → returns `null`
  - [ ] 7.11: Test: `validate()` with no test runner detected → returns `{ overall: 'skip' }` with skip check result
  - [ ] 7.12: Test: `validate()` with passing tests (mock command that exits 0) → returns `{ overall: 'pass' }`
  - [ ] 7.13: Test: `validate()` with failing tests (mock command that exits 1) → returns `{ overall: 'fail' }`
  - [ ] 7.14: Integration test: Create a temp directory with a `package.json` containing a simple test script (`"test": "node -e \"process.exit(0)\""`), run `validate()` → pass
  - [ ] 7.15: Integration test: Create a temp directory with a `package.json` containing a failing test script (`"test": "node -e \"process.exit(1)\""`), run `validate()` → fail
  - [ ] 7.16: Test: `validate()` when `'tests'` is NOT in `required_checks` → returns `{ overall: 'skip' }`
  - [ ] 7.17: Test: orchestrator with Check Gate — agent succeeds, tests pass → status `success`, commit happens
  - [ ] 7.18: Test: orchestrator with Check Gate — agent succeeds, tests fail → status `failed`, rollback called, NO commit
  - [ ] 7.19: Test: orchestrator without Check Gate (backward compat) — behaves like Story 2.4
  - [ ] 7.20: Test: review-only mode with Check Gate injected → Check Gate NOT called
  - [ ] 7.21: Use `node:os` `tmpdir()` for temp directories — clean up in `after()` hooks
  - [ ] 7.22: Build first (`npm run build`), then run `npm test`. All tests must pass

## Dev Notes

- **MVP scope — tests only**: This story implements the Check Gate for test execution ONLY. Linters, typecheckers, and AI self-review come in Epic 6 (Story 6.3). Protected paths detection comes in Story 3.2. The `CheckGateResult` structure already supports multiple checks (`checks: CheckResult[]`) to make future expansion natural.
- **`required_checks` config field**: The `ResolvedTaskConfig` already has `required_checks: string[]` (from Story 1.2). In the MVP `conservative` preset, this should default to `['tests']`. Check the actual defaults in `config/loader.ts` — if it defaults to `[]`, the Check Gate will always skip. The story should set a sensible default.
- **Test command detection strategy**: Auto-detect rather than require explicit configuration. Most projects have a standard test runner (`npm test`, `dotnet test`). The detection runs inside the isolated clone directory, so it reads the project's actual `package.json` or `.csproj` file. Custom test commands will be added in a future config field.
- **npm on Windows**: `child_process.execFileSync('npm', ...)` fails on Windows because `npm` is a `.cmd` script, not a binary. Must use `npm.cmd` on Windows. Detect via `process.platform === 'win32'`.
- **`CI=true` environment variable**: Set in the subprocess environment to prevent test runners from watching for changes (Jest), opening browsers (CRA), or prompting for input (Vitest). This is standard practice for CI environments.
- **Test timeout (5 minutes)**: Separate from the agent execution timeout (45min from config). Test suites should complete within 5 minutes for MVP. If tests take longer, they're likely hanging or stuck. This timeout is hardcoded for MVP — future: make configurable.
- **Exit code is authoritative**: The test command's exit code determines pass/fail. Exit code 0 = all tests passed. Non-zero = at least one test failed. Test count parsing is best-effort enrichment only.
- **Output truncation**: Test output can be enormous (especially with verbose/debug modes). Truncate to 50KB per stream (stdout/stderr), keeping the tail (last 50KB) since the summary typically appears at the end.
- **Rollback on test failure**: When the Check Gate fails, the orchestrator calls `gitManager.rollback(workingDirectory)` before cleanup. This restores the working directory to HEAD (pre-agent state). The rollback happens BEFORE the cleanup (which deletes the directory), ensuring the git state is clean even if cleanup fails.
- **Optional dependency pattern**: Following Story 2.5's pattern, `CheckGate` is an optional field in `OrchestratorDeps`. This preserves backward compatibility with existing Story 2.4 tests. Guard all Check Gate calls with `if (this.deps.checkGate)`.
- **No external dependencies**: The Check Gate uses only Node.js built-ins (`child_process`, `fs`, `path`). No test result parsing libraries needed — the parsers are simple regex patterns for common formats.
- **Audit logging integration**: The Check Gate does NOT call the audit logger directly. The orchestrator logs the check gate result via the `AuditLogger` (Story 2.5) if available. The Check Gate returns data; the caller decides what to log. If the audit logger (Story 2.5) is implemented, the orchestrator should call `logger.logTaskFailed()` with the check gate failure details.

### Execution Flow (Updated Orchestrator Pipeline)

```
implement mode (with Check Gate):
  parseTaskFile() → SleepTask
  resolveConfig() → ResolvedTaskConfig
  gitManager.prepare() → workingDirectory
  agentRunner.execute() → AgentResult
  ── NEW: checkGate.validate() → CheckGateResult ──
    if FAIL → gitManager.rollback() → skip commit → failed
    if PASS/SKIP → continue
  gitManager.commit() → GitCommitResult
  gitManager.cleanup()
  → ExecutionResult (includes checkGateResult)

review-only mode (unchanged):
  parseTaskFile() → SleepTask
  resolveConfig() → ResolvedTaskConfig
  gitManager.prepare() → workingDirectory
  agentRunner.review() → ReviewResult
  [NO check gate, NO commit, NO push]
  gitManager.cleanup()
  → ExecutionResult
```

### Config Field Reference

From `src/config/types.ts` (Story 1.2):
```typescript
// Already exists in ResolvedTaskConfig:
required_checks: string[];    // e.g. ['tests'] — gates to run after agent execution
protected_paths: string[];    // e.g. ['src/core/**', '.env*'] — Story 3.2 uses this
```

### Project Structure Notes

- `src/engine/check-gate.ts` — Replace stub `export {}` with `CheckGate` class
- `src/engine/check-gate-types.ts` — NEW file for `CheckVerdict`, `TestCounts`, `CheckResult`, `CheckGateResult`
- `src/engine/check-gate.test.ts` — NEW file for unit + integration tests
- `src/engine/orchestrator.ts` — MODIFY: insert Check Gate between agent execution and git commit (implement mode only)
- `src/engine/orchestrator-types.ts` — MODIFY: add optional `checkGate` to `OrchestratorDeps`, add `checkGateResult` to `ExecutionResult`
- `src/cli.ts` — MODIFY: instantiate `CheckGate`, pass to `OrchestratorDeps`, display check gate results
- `src/types.ts` — Existing, DO NOT MODIFY
- `src/config/types.ts` — Existing, DO NOT MODIFY. Read `required_checks` from `ResolvedTaskConfig`

### References

- [Source: docs/planning-artifacts/epics.md#Story 3.1] — AC definition (automated test execution, project detection, error handling)
- [Source: docs/planning-artifacts/epics.md#Epic 3] — Epic context (Quality Gate & Safe Delivery)
- [Source: docs/planning-artifacts/architecture.md#Pilier B - Night Engine] — VALIDATE (Check Gate) step in pipeline: "Module de securite critique validant les tests, le lint, et garantissant l'integrite des Protected Paths (rollback automatique si violes)"
- [Source: docs/planning-artifacts/prd.md#FR-A12] — Automated test execution (MVP: tests only)
- [Source: docs/planning-artifacts/prd.md#FR-A13] — Auto-rollback on validation failure
- [Source: docs/planning-artifacts/prd.md#NFR6] — Reliability: on failure, Git state restoration + error signaling
- [Source: runner/src/engine/check-gate.ts] — Existing stub to replace
- [Source: runner/src/config/types.ts] — `ResolvedTaskConfig` with `required_checks` and `protected_paths`
- [Source: runner/src/types.ts] — `TaskStatus`, `AgentResult` consumed by orchestrator integration
- [Source: docs/implementation-artifacts/2-2-git-manager-isolated-clone-structured-workflow.md] — `GitManager.rollback()` for check gate failure rollback
- [Source: docs/implementation-artifacts/2-4-execution-modes-review-only-implement.md] — Orchestrator pipeline where Check Gate integrates (between execute and commit)
- [Source: docs/implementation-artifacts/2-5-audit-logger-task-lifecycle.md] — `AuditLogger` for logging check gate results (optional integration)

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List
