# Story 2.3: cc-runner (Claude Code CLI Wrapper)

Status: ready-for-dev

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want the runner to execute Claude Code CLI as a subprocess with robust error handling,
So that the agent can code autonomously while the runner captures output and handles edge cases.

## Acceptance Criteria

1. **Given** a `SleepTask` of type `implement` is ready for execution
   **When** the cc-runner launches Claude Code CLI
   **Then** it runs with flags: `--dangerously-skip-permissions`, `--output-format json`, `--model sonnet`, `--max-turns 50`
   **And** the subprocess runs in print mode (`-p`) with the task description as the prompt
   **And** ANSI escape codes are not present in output (JSON output format handles this)
   **And** stdout is captured and parsed as structured JSON

2. **Given** the subprocess runs longer than the configured timeout (default 45min)
   **When** the timeout is reached
   **Then** a kill signal is sent to the subprocess
   **And** cleanup is performed (partial state logged)
   **And** the task status is set to `failed` with reason `timeout`

3. **Given** the subprocess crashes unexpectedly
   **When** the cc-runner catches the error
   **Then** it retries exactly once
   **And** if the retry also fails, the task status is set to `failed` with the captured error details
   **And** the exit code, stdout, and stderr are logged

4. **Given** the subprocess completes successfully
   **When** the cc-runner parses the JSON output
   **Then** it extracts: `result` (output text), `total_cost_usd` (cost), `usage.input_tokens` + `usage.output_tokens` (token count), `num_turns`, and `duration_ms`
   **And** it determines `filesChanged` by running `git diff --name-only` in the working directory
   **And** it returns a valid `AgentResult` object

5. **Given** the developer uses a Claude Max Plan subscription (no API key)
   **When** the cc-runner prepares the subprocess environment
   **Then** it launches `claude` without requiring `ANTHROPIC_API_KEY` — Claude Code uses the logged-in session (`claude login` on VPS)
   **And** the runner does NOT fail if `ANTHROPIC_API_KEY` is absent

   **Given** the developer uses pay-per-use API access
   **When** the cc-runner prepares the subprocess environment
   **Then** `ANTHROPIC_API_KEY` is inherited from process.env (injected by OpenClaw secrets)
   **And** the runner validates the key is present before launching the subprocess

## Tasks / Subtasks

- [ ] Task 1: Define cc-runner internal types (AC: #1, #4)
  - [ ] 1.1: Create `src/engine/agents/cc-runner-types.ts` with:
    - `ClaudeCliOutput` interface: `{ type: string; subtype: string; is_error: boolean; duration_ms: number; duration_api_ms: number; num_turns: number; result: string; session_id: string; total_cost_usd: number; usage: { input_tokens: number; output_tokens: number } }` — shape of `--output-format json` response
    - `CcRunnerOptions` interface: `{ model: string; maxTurns: number; timeout: number; workingDirectory: string; retryOnCrash: boolean }` — internal options derived from `AgentConfig`
  - [ ] 1.2: Export all types from the file

- [ ] Task 2: Implement subprocess launcher (AC: #1, #2, #3)
  - [ ] 2.1: In `src/engine/agents/cc-runner.ts`, implement private method `spawnClaude(prompt: string, options: CcRunnerOptions): Promise<{ stdout: string; stderr: string; exitCode: number | null }>`
  - [ ] 2.2: Use `child_process.spawn('claude', [...args], { cwd, env, stdio })` — NOT `exec` or `execSync` (need streaming + timeout control)
  - [ ] 2.3: Build args array:
    ```
    ['-p', prompt,
     '--dangerously-skip-permissions',
     '--output-format', 'json',
     '--model', options.model,
     '--max-turns', String(options.maxTurns)]
    ```
  - [ ] 2.4: Set subprocess environment:
    - Inherit `process.env` — this propagates BOTH auth modes:
      - **Plan Max**: Claude Code uses the logged-in session from `~/.claude/` (no env var needed — `claude login` was run once on VPS)
      - **API Key**: `ANTHROPIC_API_KEY` from OpenClaw secrets (injected into process.env)
    - `GITHUB_TOKEN` from OpenClaw secrets (for git push in git-manager, also available to Claude)
    - Force `LANG=en_US.UTF-8` for consistent encoding
    - Set `DISABLE_AUTOUPDATER=1` — prevent auto-update prompts in headless execution
    - Set `DISABLE_TELEMETRY=1` — no telemetry in automated execution
    - Set `DISABLE_COST_WARNINGS=1` — cost warnings would pollute stderr parsing
    - Do NOT set or require `ANTHROPIC_API_KEY` — it is optional (Plan Max users don't have one)
  - [ ] 2.5: Set `cwd` to `options.workingDirectory` (the isolated clone from git-manager)
  - [ ] 2.6: Capture `stdout` and `stderr` by collecting chunks into buffers
  - [ ] 2.7: Implement buffer size limit: truncate stdout/stderr if they exceed 1MB (1_048_576 bytes). On truncation, keep the FIRST 512KB and LAST 512KB with a `\n...[truncated ${totalBytes - 1MB} bytes]...\n` marker in between. This preserves both the initial output and the final result
  - [ ] 2.8: Return a Promise that resolves when the subprocess exits, with `{ stdout, stderr, exitCode }`

- [ ] Task 3: Implement timeout mechanism (AC: #2)
  - [ ] 3.1: In `spawnClaude()`, start a timer with `setTimeout(callback, options.timeout)` where timeout is in milliseconds
  - [ ] 3.2: On timeout, send `SIGTERM` to the subprocess via `childProcess.kill('SIGTERM')`
  - [ ] 3.3: If process hasn't exited 5 seconds after SIGTERM, send `SIGKILL` — escalated kill
  - [ ] 3.4: On Windows, use `childProcess.kill()` (no signal argument) which sends `taskkill` — SIGTERM is not supported on Windows
  - [ ] 3.5: Clear the timeout timer when subprocess exits normally (prevent timer leak)
  - [ ] 3.6: On timeout, set a `timedOut` flag on the result so the caller knows the reason
  - [ ] 3.7: Default timeout: `45 * 60 * 1000` (45 minutes in ms) — from `AgentConfig.timeout`

- [ ] Task 4: Implement output parser (AC: #4)
  - [ ] 4.1: Implement private method `parseClaudeOutput(stdout: string): ClaudeCliOutput | null`
  - [ ] 4.2: Parse stdout as JSON (`JSON.parse(stdout)`). On parse failure, return `null` — caller handles as error
  - [ ] 4.3: Validate required fields exist: `type`, `result`, `total_cost_usd`, `usage`
  - [ ] 4.4: Handle `is_error: true` in the CLI output — this means Claude itself reported an error (API failure, etc.)
  - [ ] 4.5: Handle `subtype: 'error_max_turns'` — max turns reached, execution incomplete
  - [ ] 4.6: Extract `filesChanged` by running `git diff --name-only HEAD` in the working directory after execution (separate from Claude output — Claude doesn't report this)

- [ ] Task 5: Implement execute() — full implementation replacing stub (AC: #1, #2, #3, #4)
  - [ ] 5.1: Replace the stub `execute()` method in the `CcRunner` class
  - [ ] 5.2: **Auth pre-check**: Before launching, detect auth mode:
    - If `ANTHROPIC_API_KEY` is set in process.env → API Key mode (pay-per-use)
    - If `ANTHROPIC_API_KEY` is NOT set → Plan Max mode (assume `claude login` was done)
    - Do NOT fail on missing `ANTHROPIC_API_KEY` — let Claude CLI handle its own auth. If auth fails, the subprocess will exit with a non-zero code and the error message will be captured in stderr
    - Log which auth mode is detected (for debugging): `"Auth mode: Plan Max (session-based)"` or `"Auth mode: API Key"`
  - [ ] 5.3: Build prompt for implement mode: `task.description` (the raw task description is the prompt — the developer wrote it for the agent)
  - [ ] 5.4: Map `AgentConfig` to `CcRunnerOptions`: `{ model: config.model, maxTurns: config.maxTurns, timeout: config.timeout, workingDirectory: config.workingDirectory, retryOnCrash: true }`
  - [ ] 5.5: Call `spawnClaude(prompt, options)` — first attempt
  - [ ] 5.6: If subprocess exits with non-zero code AND `retryOnCrash` is true AND it was NOT a timeout:
    - Log the first failure (exitCode, stderr)
    - Call `spawnClaude(prompt, options)` — retry (exactly once)
    - If retry also fails, return `AgentResult` with `success: false` and combined error details
  - [ ] 5.7: If subprocess exits with zero code, parse JSON output
  - [ ] 5.8: If JSON parse fails (stdout wasn't valid JSON), return `AgentResult` with `success: false, error: 'Failed to parse Claude output'` and include raw stdout in `output`
  - [ ] 5.9: If timeout, return `AgentResult` with `success: false, error: 'timeout', output: partialStdout`
  - [ ] 5.10: On success, build `AgentResult`:
    - `success: !parsedOutput.is_error && parsedOutput.subtype === 'success'`
    - `output: parsedOutput.result`
    - `filesChanged`: from `git diff --name-only HEAD`
    - `tokenCount: parsedOutput.usage.input_tokens + parsedOutput.usage.output_tokens`
    - `costEstimate: parsedOutput.total_cost_usd`
    - `error`: set if `is_error` or `subtype !== 'success'`
  - [ ] 5.11: **CRITICAL**: Sanitize output — strip any occurrences of `ANTHROPIC_API_KEY` or `GITHUB_TOKEN` values from stdout/stderr before storing in `AgentResult.output`

- [ ] Task 6: Implement review() — review mode execution (AC: #1)
  - [ ] 6.1: Replace the stub `review()` method
  - [ ] 6.2: Build review prompt: `"Review the following files for bugs, security issues, and code quality. Files to review: ${paths.join(', ')}. Provide structured analysis with issues (severity: critical/warning/info), confidence level, and suggestions."`
  - [ ] 6.3: Call `spawnClaude(reviewPrompt, options)` with `maxTurns` from `ReviewConfig`
  - [ ] 6.4: Parse the result text to extract `ReviewResult` — since Claude returns free text, parse for: issues list, confidence level, suggestions
  - [ ] 6.5: If parsing structured review fails, return a basic `ReviewResult` with the raw text as a single suggestion
  - [ ] 6.6: **NOTE**: Review mode is read-only conceptually, but the cc-runner itself doesn't enforce read-only (that's the orchestrator's job in Story 2.4)

- [ ] Task 7: Implement abort() — process termination (AC: #2)
  - [ ] 7.1: Replace the stub `abort()` method
  - [ ] 7.2: Store the active `ChildProcess` reference as a class property `private activeProcess: ChildProcess | null`
  - [ ] 7.3: On abort: if `activeProcess` exists, send `SIGTERM`, wait 5s, then `SIGKILL` (same escalation pattern as timeout)
  - [ ] 7.4: Set `activeProcess = null` after termination
  - [ ] 7.5: Return a resolved Promise after the process is confirmed killed
  - [ ] 7.6: If no active process, resolve immediately (no-op)

- [ ] Task 8: Write unit tests (AC: #1, #2, #3, #4)
  - [ ] 8.1: Create `src/engine/agents/cc-runner.test.ts` using `node:test` and `node:assert`
  - [ ] 8.2: Test: `parseClaudeOutput()` with valid JSON → returns `ClaudeCliOutput`
  - [ ] 8.3: Test: `parseClaudeOutput()` with invalid JSON → returns `null`
  - [ ] 8.4: Test: `parseClaudeOutput()` with `is_error: true` → detected as error
  - [ ] 8.5: Test: `parseClaudeOutput()` with `subtype: 'error_max_turns'` → detected as incomplete
  - [ ] 8.6: Test: args builder constructs correct argument array with all flags
  - [ ] 8.7: Test: environment variables include `LANG=en_US.UTF-8`, `DISABLE_AUTOUPDATER=1`, `DISABLE_TELEMETRY=1`
  - [ ] 8.8: Test: buffer truncation at 1MB with preserved start/end
  - [ ] 8.9: Test: secret sanitization removes API key values from output (only when env var is set)
  - [ ] 8.10: Test: auth mode detection — `ANTHROPIC_API_KEY` set → logs "API Key" mode
  - [ ] 8.11: Test: auth mode detection — `ANTHROPIC_API_KEY` absent → logs "Plan Max" mode, does NOT throw
  - [ ] 8.12: Test: `execute()` with mocked subprocess — success path returns valid `AgentResult`
  - [ ] 8.13: Test: `execute()` with mocked subprocess — crash + retry behavior (first fails, second succeeds)
  - [ ] 8.14: Test: `execute()` with mocked subprocess — double crash returns failed `AgentResult`
  - [ ] 8.15: Test: `execute()` with timeout — returns `AgentResult` with `error: 'timeout'`
  - [ ] 8.16: Test: `abort()` with active process — process is killed
  - [ ] 8.17: Test: `abort()` without active process — no-op
  - [ ] 8.18: **Mocking strategy**: Use `node:test` mock API (`mock.method()`) to mock `child_process.spawn`. Do NOT actually launch `claude` CLI in tests — it requires an API key and would incur real costs
  - [ ] 8.19: Build first (`npm run build`), then run `npm test`. All tests must pass

## Dev Notes

- **CLI binary**: The binary is `claude` (NOT `claude-code`). Installed via `npm install -g @anthropic-ai/claude-code`. The runner expects `claude` to be available on PATH.
- **Dual authentication modes**: The cc-runner supports TWO auth strategies — do NOT hardcode a single one:
  - **Option A — Plan Max (no API key needed)**: The developer runs `claude login` once on the VPS. Claude Code uses the stored session from `~/.claude/`. No `ANTHROPIC_API_KEY` required. This is the simplest setup.
  - **Option B — API Key (pay-per-use)**: `ANTHROPIC_API_KEY` is configured via OpenClaw secrets and injected into `process.env`. Claude Code uses this key for API calls.
  - The cc-runner MUST NOT fail if `ANTHROPIC_API_KEY` is absent — it simply inherits `process.env` and lets Claude CLI handle its own auth. If auth fails (no session AND no key), the subprocess exits with a non-zero code and the error is captured normally.
- **Print mode (`-p`)**: This is the critical flag for headless execution. Without `-p`, Claude Code starts an interactive REPL which will hang as a subprocess. Always use `-p` with the prompt as the next argument.
- **JSON output**: `--output-format json` returns a single JSON object on stdout containing `result`, `total_cost_usd`, `usage`, `num_turns`, `duration_ms`, `session_id`, `is_error`, and `subtype`. This eliminates the need for ANSI stripping — JSON values are clean text.
- **spawn, NOT exec**: Use `child_process.spawn()` for async streaming control. `execSync` blocks the event loop, and `exec` has a default 1MB buffer limit. `spawn` allows real-time stdout/stderr collection and timeout management.
- **Windows compatibility**: On Windows, `SIGTERM` is not supported. `childProcess.kill()` without arguments uses `taskkill`. The escalation pattern (SIGTERM → wait → SIGKILL) should degrade gracefully: on Windows, just call `kill()` which forcefully terminates.
- **Retry logic**: Exactly 1 retry on subprocess crash (non-zero exit, non-timeout). This handles transient failures (API hiccup, network glitch). Timeout is NOT retried — if it timed out once, it will likely time out again.
- **Buffer truncation**: 1MB limit prevents memory issues on long-running tasks. Keep first 512KB + last 512KB to preserve both the initial context and final result. The JSON output from `--output-format json` is typically small (the `result` field), but stderr can grow large with verbose logging.
- **Secret sanitization**: Before storing output, replace any occurrence of `process.env['ANTHROPIC_API_KEY']` and `process.env['GITHUB_TOKEN']` values with `***` (only if the env var is actually set — Plan Max users won't have `ANTHROPIC_API_KEY`). This prevents accidental secret leakage in audit logs or morning reports.
- **AgentConfig mapping**: `AgentConfig.model` → `--model`, `AgentConfig.maxTurns` → `--max-turns`, `AgentConfig.timeout` → setTimeout duration, `AgentConfig.workingDirectory` → subprocess `cwd`.
- **filesChanged detection**: After Claude finishes, run `git diff --name-only HEAD` in the working directory to get the list of changed files. This is more reliable than parsing Claude's output. Uses `execFileSync` from Story 2.2 pattern.
- **Testing**: Mock `child_process.spawn` — do NOT call `claude` CLI in tests. Use `node:test` mock API. Create fake stdout/stderr to test output parsing and error handling.
- **No dependency on simple-git or execa**: Use native `node:child_process` only. Consistent with Story 2.2's approach.

### Claude Code CLI Invocation (MVP)

```bash
# Implement mode
claude -p "Add user authentication with JWT tokens" \
  --dangerously-skip-permissions \
  --output-format json \
  --model sonnet \
  --max-turns 50

# Review mode
claude -p "Review the following files for bugs..." \
  --dangerously-skip-permissions \
  --output-format json \
  --model sonnet \
  --max-turns 10
```

### JSON Output Shape

```json
{
  "type": "result",
  "subtype": "success",
  "is_error": false,
  "duration_ms": 180000,
  "duration_api_ms": 170000,
  "num_turns": 12,
  "result": "I've implemented the authentication module...",
  "session_id": "abc-123",
  "total_cost_usd": 0.45,
  "usage": {
    "input_tokens": 25000,
    "output_tokens": 8000
  }
}
```

### Project Structure Notes

- `src/engine/agents/cc-runner.ts` — Replace stub methods with full implementation. Keep `implements AgentRunner` contract
- `src/engine/agents/cc-runner-types.ts` — NEW file for `ClaudeCliOutput`, `CcRunnerOptions` types
- `src/engine/agents/cc-runner.test.ts` — NEW file for unit tests with mocked subprocess
- `src/engine/agents/agent-runner.ts` — Existing, DO NOT MODIFY. `AgentRunner` interface, `AgentConfig`, `ReviewConfig`
- `src/types.ts` — Existing, DO NOT MODIFY. `SleepTask`, `AgentResult`, `ReviewResult`, `ReviewIssue`

### References

- [Source: docs/planning-artifacts/epics.md#Story 2.3] — AC definition (CLI flags, timeout, retry, output capture)
- [Source: docs/planning-artifacts/architecture.md#Pilier B - Night Engine] — Agent execution lifecycle, cc-runner mitigations
- [Source: docs/planning-artifacts/prd.md#NFR9] — cc-runner robustness: strip ANSI, non-interactive, UTF-8, timeout+kill, buffer limit, 1x retry
- [Source: runner/src/engine/agents/agent-runner.ts] — `AgentRunner` interface, `AgentConfig`, `ReviewConfig`
- [Source: runner/src/engine/agents/cc-runner.ts] — Existing stub to replace
- [Source: runner/src/types.ts] — `AgentResult`, `ReviewResult`, `ReviewIssue` return types
- [Source: docs/implementation-artifacts/2-2-git-manager-isolated-clone-structured-workflow.md] — Git manager provides `workingDirectory`, `git diff --name-only` pattern
- [Source: docs/implementation-artifacts/1-3-agnostic-abstractions-agentrunner-adapters-modes.md] — Interface contracts defined in Story 1.3
- [Web: Claude Code CLI reference — code.claude.com/docs/en/cli-reference] — `-p`, `--output-format json`, `--dangerously-skip-permissions`, `--max-turns`
- [Web: Claude Code headless mode — code.claude.com/docs/en/headless] — Subprocess invocation patterns, environment variables

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List
