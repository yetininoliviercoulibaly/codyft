# Story 2.4: Execution Modes (Review-Only & Implement)

Status: ready-for-dev

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want the runner to support both Review-Only and Implement execution modes,
So that I can start with zero-risk code review before trusting the agent to modify my code.

## Acceptance Criteria

1. **Given** a `SleepTask` has `type: implement`
   **When** the Night Engine orchestrator executes the task
   **Then** the orchestrator runs the full pipeline: parse → config resolve → git prepare → cc-runner execute → git commit → git push
   **And** the task status transitions: `queued` → `running` → `success` (or `failed`)

2. **Given** a `SleepTask` has `type: review-only`
   **When** the Night Engine orchestrator executes the task
   **Then** the cc-runner is invoked with a review-focused prompt (analyze code, identify bugs, suggest improvements)
   **And** NO `git add`, `git commit`, or `git push` operations are performed
   **And** the review output is captured as structured analysis (issues, confidence level, suggestions)
   **And** the task status transitions: `queued` → `running` → `success` (or `failed`)

3. **Given** the orchestrator receives a `SleepTask` from the parser
   **When** it starts execution
   **Then** it resolves the full 3-level config using `resolveConfig()` with the task's `configOverrides`
   **And** it derives `AgentConfig` from the resolved config (model, maxTurns, timeout, workingDirectory)

4. **Given** any step in the pipeline fails (clone, execute, commit, push)
   **When** the orchestrator catches the failure
   **Then** the task status is set to `failed` with a clear error reason
   **And** cleanup is performed (git-manager cleanup on the isolated directory)
   **And** an `ExecutionResult` is returned with all captured data (output, tokens, cost, error)

5. **Given** the CLI receives a `--file` argument
   **When** the user runs `codyft run --file task.yml`
   **Then** the full pipeline executes: parse file → orchestrate → report result
   **And** the exit code is 0 on success, 1 on failure

## Tasks / Subtasks

- [ ] Task 1: Define orchestrator types (AC: #1, #2, #4)
  - [ ] 1.1: Create `src/engine/orchestrator-types.ts` with:
    - `ExecutionResult` interface: `{ taskId: string; type: TaskType; status: TaskStatus; agentResult?: AgentResult; reviewResult?: ReviewResult; resolvedConfig: ResolvedTaskConfig; workingDirectory?: string; startTime: Date; endTime: Date; durationMs: number; error?: string }`
    - `OrchestratorDeps` interface: `{ agentRunner: AgentRunner; configFile: CodyftConfigFile; projectName?: string }` — dependency injection for testability
  - [ ] 1.2: Import `TaskType`, `TaskStatus`, `AgentResult`, `ReviewResult` from `../types.js` — DO NOT duplicate
  - [ ] 1.3: Import `ResolvedTaskConfig` from `../config/types.js`
  - [ ] 1.4: Import `AgentRunner` from `./agents/agent-runner.js`
  - [ ] 1.5: Export all types

- [ ] Task 2: Implement orchestrator — implement mode pipeline (AC: #1, #3, #4)
  - [ ] 2.1: Replace stub `export {}` in `src/engine/orchestrator.ts` with class `Orchestrator`
  - [ ] 2.2: Constructor: `constructor(deps: OrchestratorDeps)` — stores dependencies
  - [ ] 2.3: Implement `executeTask(task: SleepTask): Promise<ExecutionResult>` — the main entry point
  - [ ] 2.4: Step 0 — Config resolution:
    - Extract `taskOverrides` from `task.configOverrides` (cast to `TaskOverrides` — compatible shape per Story 2.1)
    - Call `resolveConfig(deps.configFile, deps.projectName, taskOverrides)` to get `ResolvedTaskConfig`
    - Derive `AgentConfig` from resolved config:
      - `model`: `'sonnet'` (MVP default — future: from config)
      - `maxTurns`: `50` (MVP default — future: from config)
      - `timeout`: `resolvedConfig.limits.max_duration_hours * 3_600_000` (convert hours to ms)
      - `workingDirectory`: set after git prepare
  - [ ] 2.5: Step 1 — Git prepare (implement mode ONLY):
    - Import and instantiate `GitManager` from `./git-manager.js`
    - Call `gitManager.prepare(task)` → get `GitPrepareResult`
    - If `cloneSuccess === false`, return failed `ExecutionResult` immediately with `error: prepareResult.error`
    - Set `agentConfig.workingDirectory` to `prepareResult.workingDirectory`
  - [ ] 2.6: Step 2 — Agent execution:
    - Set `task.status = 'running'`
    - Call `deps.agentRunner.execute(task, agentConfig)` → get `AgentResult`
  - [ ] 2.7: Step 3 — Git commit & push (implement mode ONLY, on agent success):
    - If `agentResult.success === true`:
      - Call `gitManager.commit(task, workingDirectory)` → get `GitCommitResult`
      - If commit/push fails, set status to `partial` (agent succeeded but push failed)
    - If `agentResult.success === false`:
      - Skip commit/push, set status to `failed`
  - [ ] 2.8: Step 4 — Cleanup:
    - Always call `gitManager.cleanup(workingDirectory)` — even on failure
    - Log cleanup result (success/failure)
  - [ ] 2.9: Build and return `ExecutionResult` with all captured data
  - [ ] 2.10: Wrap entire pipeline in try/catch — any uncaught exception results in a `failed` ExecutionResult with the error message

- [ ] Task 3: Implement orchestrator — review-only mode pipeline (AC: #2, #3, #4)
  - [ ] 3.1: In `executeTask()`, branch on `task.type`:
    - `'implement'` → full pipeline (Task 2)
    - `'review-only'` → review pipeline (this task)
  - [ ] 3.2: Step 0 — Config resolution: same as implement mode (Task 2.4)
  - [ ] 3.3: Step 1 — Git prepare (review-only ALSO clones, for the agent to read code):
    - Call `gitManager.prepare(task)` → clone the repo so the agent can read files
    - Set `agentConfig.workingDirectory` to the cloned directory
  - [ ] 3.4: Step 2 — Agent review execution:
    - Build `ReviewConfig`: `{ model: 'sonnet', maxTurns: 10, targetPaths: ['.'] }` (review entire repo in MVP)
    - Call `deps.agentRunner.review(['.'], reviewConfig)` → get `ReviewResult`
  - [ ] 3.5: Step 3 — NO commit, NO push:
    - **CRITICAL**: Do NOT call `gitManager.commit()` or any git push
    - The review-only mode is read-only — no mutations to the remote repo
    - Even if the agent accidentally modified files during review (bug in cc-runner), the changes are discarded at cleanup
  - [ ] 3.6: Step 4 — Cleanup:
    - Always call `gitManager.cleanup(workingDirectory)` — remove cloned directory
  - [ ] 3.7: Build `ExecutionResult` with `reviewResult` instead of `agentResult`
  - [ ] 3.8: Set status to `success` if review completed, `failed` if it threw

- [ ] Task 4: Wire orchestrator to CLI (AC: #5)
  - [ ] 4.1: In `src/cli.ts`, update the `run` command action handler
  - [ ] 4.2: When `--file <path>` is provided:
    - Call `parseTaskFile(filePath)` from Story 2.1 → get `ParseResult`
    - If parse fails (`ok: false`), print errors to stderr and exit with code 1
    - If parse succeeds (`ok: true`), proceed to orchestration
  - [ ] 4.3: Create `OrchestratorDeps`:
    - `agentRunner`: `new CcRunner()` — default agent
    - `configFile`: from `loadConfigFile(options.config)` — already in CLI
    - `projectName`: from `options.project` — already in CLI
  - [ ] 4.4: Create `Orchestrator` and call `executeTask(parseResult.task)`
  - [ ] 4.5: Print `ExecutionResult` summary to stdout:
    - Task ID, type, status
    - Duration in seconds
    - Token count and cost (if available)
    - Files changed count (implement mode)
    - Review summary (review-only mode)
    - Error message if failed
  - [ ] 4.6: Set `process.exitCode = result.status === 'failed' ? 1 : 0`
  - [ ] 4.7: Make the action handler `async` (it calls async orchestrator)

- [ ] Task 5: Write unit tests (AC: #1, #2, #3, #4, #5)
  - [ ] 5.1: Create `src/engine/orchestrator.test.ts` using `node:test` and `node:assert`
  - [ ] 5.2: Create mock `AgentRunner` implementing the interface with controllable returns
  - [ ] 5.3: Create mock `GitManager` or use real `GitManager` with local temp git repos
  - [ ] 5.4: Test: implement mode — successful full pipeline → status `success`, agentResult populated, files changed
  - [ ] 5.5: Test: implement mode — agent fails → status `failed`, no commit/push attempted
  - [ ] 5.6: Test: implement mode — agent succeeds but push fails → status `partial`
  - [ ] 5.7: Test: implement mode — git prepare fails → status `failed`, no agent execution
  - [ ] 5.8: Test: review-only mode — successful review → status `success`, reviewResult populated
  - [ ] 5.9: Test: review-only mode — NO commit or push called (verify mock never called)
  - [ ] 5.10: Test: review-only mode — review fails → status `failed`
  - [ ] 5.11: Test: config resolution with task configOverrides merges correctly
  - [ ] 5.12: Test: cleanup always runs (even on failure) — verify mock called
  - [ ] 5.13: Test: ExecutionResult contains correct timing data (startTime, endTime, durationMs)
  - [ ] 5.14: Test: unknown task type → returns `failed` with error
  - [ ] 5.15: Build first (`npm run build`), then run `npm test`. All tests must pass

## Dev Notes

- **This is the central integration point**: The orchestrator ties together ALL modules from Stories 2.1–2.3. It is the Night Engine's main execution loop.
- **Dependency injection**: The `Orchestrator` takes `OrchestratorDeps` in its constructor for testability. Tests inject mock `AgentRunner` and can control behavior. The `GitManager` is instantiated internally (not injected in MVP) but uses real filesystem operations in integration tests.
- **Config resolution**: The orchestrator calls `resolveConfig()` from Story 1.2 with the task's `configOverrides`. This completes the pipeline: YAML file → parser → `SleepTask.configOverrides` → `resolveConfig()` → `ResolvedTaskConfig` → `AgentConfig`. The parser (Story 2.1) extracts overrides, the orchestrator merges them.
- **Review-only safety**: Review mode STILL clones the repo (the agent needs to read the code), but NEVER commits or pushes. Even if the agent modifies files (a cc-runner bug), the changes are discarded when `cleanup()` removes the clone directory. This is defense-in-depth.
- **Status transitions**: `queued` → `running` → `success` | `partial` | `failed`. The `partial` status is for when the agent succeeded but the git push failed (the work is done locally but not delivered). The task can be retried.
- **Error propagation**: The orchestrator NEVER throws. It catches all errors and wraps them in `ExecutionResult.error`. The CLI handler only needs to check `result.status`.
- **CLI integration**: The `run` command becomes the full end-to-end pipeline: `--file task.yml --config codyft.config.yml --project deleggo`. This is the "dogfooding" entry point for Phase 0.
- **Audit logging**: NOT integrated in this story. The audit logger (Story 2.5) will wrap the orchestrator calls. The orchestrator returns data; the caller decides what to log.
- **Check Gate**: NOT integrated in this story. The Check Gate (Epic 3) will be inserted between agent execution and git commit. The orchestrator structure supports this — Step 3 can be expanded to include validation before commit.
- **Model and maxTurns defaults**: Hardcoded to `sonnet` / `50` for MVP. Future stories will add these to `ResolvedTaskConfig` or derive from preset. This is acceptable for Phase 0 (conservative preset, single agent).

### Execution Flow Diagram

```
implement mode:
  parseTaskFile() → SleepTask
  resolveConfig() → ResolvedTaskConfig
  gitManager.prepare() → workingDirectory
  agentRunner.execute() → AgentResult
  [future: checkGate.validate()]
  gitManager.commit() → GitCommitResult
  gitManager.cleanup()
  → ExecutionResult

review-only mode:
  parseTaskFile() → SleepTask
  resolveConfig() → ResolvedTaskConfig
  gitManager.prepare() → workingDirectory
  agentRunner.review() → ReviewResult
  [NO commit, NO push]
  gitManager.cleanup()
  → ExecutionResult
```

### Project Structure Notes

- `src/engine/orchestrator.ts` — Replace stub `export {}` with `Orchestrator` class
- `src/engine/orchestrator-types.ts` — NEW file for `ExecutionResult`, `OrchestratorDeps`
- `src/engine/orchestrator.test.ts` — NEW file for unit + integration tests
- `src/cli.ts` — MODIFY: wire `--file` → `parseTaskFile()` → `Orchestrator.executeTask()`
- `src/engine/git-manager.ts` — Existing (Story 2.2), consumed by orchestrator
- `src/engine/agents/cc-runner.ts` — Existing (Story 2.3), consumed via `AgentRunner` interface
- `src/sleep-queue/parser.ts` — Existing (Story 2.1), `parseTaskFile()` called from CLI
- `src/config/loader.ts` — Existing (Story 1.2), `resolveConfig()` called by orchestrator
- `src/types.ts` — Existing, DO NOT MODIFY

### References

- [Source: docs/planning-artifacts/epics.md#Story 2.4] — AC definition (review-only vs implement modes)
- [Source: docs/planning-artifacts/architecture.md#Pilier B - Night Engine] — PREPARE → EXECUTE → VALIDATE → COMMIT & PR → LOG lifecycle
- [Source: docs/planning-artifacts/prd.md#FR-A9] — Review-Only mode (read-only, trust funnel)
- [Source: docs/planning-artifacts/prd.md#FR-A10] — Implement mode execution
- [Source: runner/src/engine/orchestrator.ts] — Existing stub to replace
- [Source: runner/src/engine/agents/agent-runner.ts] — `AgentRunner` interface, `AgentConfig`, `ReviewConfig`
- [Source: runner/src/engine/agents/cc-runner.ts] — Default `AgentRunner` implementation (Story 2.3)
- [Source: runner/src/engine/git-manager.ts] — `GitManager` class (Story 2.2)
- [Source: runner/src/sleep-queue/parser.ts] — `parseTaskFile()` entry point (Story 2.1)
- [Source: runner/src/config/loader.ts] — `loadConfigFile()`, `resolveConfig()` (Story 1.2)
- [Source: runner/src/config/types.ts] — `ResolvedTaskConfig`, `TaskOverrides`
- [Source: runner/src/types.ts] — `SleepTask`, `TaskType`, `TaskStatus`, `AgentResult`, `ReviewResult`
- [Source: docs/implementation-artifacts/2-1-yaml-task-parser-sleep-queue-mvp.md] — Parser produces SleepTask with configOverrides
- [Source: docs/implementation-artifacts/2-2-git-manager-isolated-clone-structured-workflow.md] — GitManager API (prepare, commit, rollback, cleanup)
- [Source: docs/implementation-artifacts/2-3-cc-runner-claude-code-cli-wrapper.md] — CcRunner execute/review/abort

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List
