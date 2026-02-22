# Story 2.6: Deferred Execution & Force-Stop

Status: ready-for-dev

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want to schedule task execution for a specific time and be able to force-stop a running task,
So that I can queue work for the night and maintain control over runaway executions.

## Acceptance Criteria

1. **Given** a task YAML includes a `schedule` field (e.g., `"23:00"` or cron expression)
   **When** the scheduler processes the task
   **Then** the task remains `queued` until the scheduled time
   **And** execution begins automatically at the specified time

2. **Given** no `schedule` field is specified
   **When** the scheduler processes the task
   **Then** execution begins immediately

3. **Given** a task is currently `running`
   **When** the user triggers a force-stop command (via CLI `codyft stop`)
   **Then** a kill signal is sent to the agent subprocess
   **And** the git state is restored (`git reset --hard` on the working branch)
   **And** the task status is set to `failed` with reason `force-stopped`
   **And** the force-stop event is logged in the audit logger BEFORE any notification is sent

4. **Given** no task is currently running
   **When** the user triggers a force-stop command
   **Then** the CLI reports "No running task to stop" and exits cleanly

## Tasks / Subtasks

- [ ] Task 1: Extend parser types for schedule field (AC: #1, #2)
  - [ ] 1.1: In `src/sleep-queue/types.ts`, add `schedule?: unknown` to the `RawTaskInput` interface
  - [ ] 1.2: In `src/sleep-queue/types.ts`, add `TaskFileSchema.task.schedule` to match
  - [ ] 1.3: In `src/types.ts`, add `schedule?: string` to the `SleepTask` interface — optional field, `undefined` means immediate execution
  - [ ] 1.4: In `src/sleep-queue/parser.ts`, extract `schedule` from raw input and validate:
    - If present, must be a string
    - Accept two formats: time-only (`"HH:MM"` — e.g., `"23:00"`) or cron expression (e.g., `"0 23 * * *"`)
    - Time-only validation: match `/^\d{2}:\d{2}$/` and validate hours 00-23, minutes 00-59
    - Cron validation: basic format check (5 space-separated fields). Full cron parsing is NOT required in MVP
    - On invalid format, add to validation errors: `"schedule must be 'HH:MM' or a cron expression: <value>"`
  - [ ] 1.5: Store validated `schedule` on the `SleepTask` object

- [ ] Task 2: Implement scheduler (AC: #1, #2)
  - [ ] 2.1: Replace stub `export {}` in `src/sleep-queue/scheduler.ts` with the `Scheduler` class
  - [ ] 2.2: Implement `scheduleTask(task: SleepTask, executor: () => Promise<void>): Promise<void>`
    - If `task.schedule` is undefined → call `executor()` immediately, return its Promise
    - If `task.schedule` is a `HH:MM` string → calculate delay until that time today (or tomorrow if the time has passed)
    - If `task.schedule` is a cron expression → parse next occurrence and calculate delay
  - [ ] 2.3: For `HH:MM` scheduling:
    - Parse hours and minutes from the string
    - Create target `Date` for today at `HH:MM`
    - If target is in the past, add 24 hours (schedule for tomorrow)
    - Calculate `delayMs = targetDate.getTime() - Date.now()`
    - Use `setTimeout(executor, delayMs)` — simple timer (MVP: 1 task, no complex scheduling needed)
  - [ ] 2.4: For cron expressions (MVP minimal):
    - Do NOT install a cron library. Parse only the hour and minute from a simple `"M H * * *"` pattern
    - If the cron expression is more complex than `"M H * * *"`, fall back to immediate execution with a warning: `"Complex cron not supported in MVP — executing immediately"`
  - [ ] 2.5: Store the timer reference (`NodeJS.Timeout`) for cancellation
  - [ ] 2.6: Implement `cancel(): void` — clears the timer if one is active, does NOT call executor
  - [ ] 2.7: Log scheduling info: `"Task ${task.id} scheduled for ${targetTime}"` or `"Task ${task.id} executing immediately (no schedule)"`

- [ ] Task 3: Implement task state file for force-stop IPC (AC: #3, #4)
  - [ ] 3.1: Create `src/engine/task-state.ts` with functions for inter-process communication between the running orchestrator and the `codyft stop` CLI command
  - [ ] 3.2: Implement `writeTaskState(state: RunningTaskState): void`
    - `RunningTaskState`: `{ taskId: string; pid: number; workingDirectory: string; startTime: string }`
    - Write to `.codyft/running-task.json` — synchronous `writeFileSync`
    - This file signals "a task is currently running" and provides the info needed to stop it
  - [ ] 3.3: Implement `readTaskState(): RunningTaskState | null`
    - Read `.codyft/running-task.json` — return parsed JSON or `null` if file doesn't exist
  - [ ] 3.4: Implement `clearTaskState(): void`
    - Delete `.codyft/running-task.json` — called when task completes or is stopped
  - [ ] 3.5: The orchestrator calls `writeTaskState()` when a task starts running and `clearTaskState()` when it completes (success, failure, or force-stop)

- [ ] Task 4: Implement force-stop mechanism (AC: #3)
  - [ ] 4.1: Create `src/engine/force-stop.ts` with function `forceStopRunningTask(): ForceStopResult`
  - [ ] 4.2: `ForceStopResult`: `{ stopped: boolean; taskId?: string; error?: string }`
  - [ ] 4.3: Implementation:
    - Read task state from `.codyft/running-task.json` via `readTaskState()`
    - If no running task → return `{ stopped: false, error: 'No running task to stop' }`
    - If running task found:
      - Send `SIGTERM` to `state.pid` using `process.kill(state.pid, 'SIGTERM')`
      - Wait 5 seconds, then send `SIGKILL` if process still exists (check with `process.kill(pid, 0)`)
      - On Windows: `process.kill(state.pid)` (no signal argument)
  - [ ] 4.4: After killing the process, perform git rollback:
    - If `state.workingDirectory` exists, call git-manager `rollback(state.workingDirectory)`
    - Then call git-manager `cleanup(state.workingDirectory)` to remove the isolated clone
  - [ ] 4.5: Log the force-stop event in audit logger: `logForceStop(state.taskId, 'User initiated force-stop')`
    - **CRITICAL**: Log BEFORE cleanup (write-before-network/action pattern from NFR8)
  - [ ] 4.6: Clear task state file: `clearTaskState()`
  - [ ] 4.7: Return `{ stopped: true, taskId: state.taskId }`
  - [ ] 4.8: Handle edge cases:
    - Process already dead (ESRCH) → still clean up state file and working directory
    - Permission denied (EPERM) → return error, do NOT delete state file (manual intervention needed)

- [ ] Task 5: Add CLI `stop` command (AC: #3, #4)
  - [ ] 5.1: In `src/cli.ts`, add a new `stop` command: `program.command('stop').description('Force-stop the currently running task')`
  - [ ] 5.2: Action handler:
    - Call `forceStopRunningTask()`
    - If `result.stopped` → print `"Task ${result.taskId} force-stopped successfully"` and exit 0
    - If `!result.stopped` → print `result.error` to stderr and exit 1
  - [ ] 5.3: Make the command synchronous (no async needed — `process.kill` is sync)

- [ ] Task 6: Integrate scheduler and state tracking with orchestrator (AC: #1, #2, #3)
  - [ ] 6.1: In `src/engine/orchestrator.ts`, add `Scheduler` to imports
  - [ ] 6.2: In `executeTask()`, wrap the execution in the scheduler:
    - Create `Scheduler` instance
    - Call `scheduler.scheduleTask(task, async () => { /* existing pipeline */ })`
    - This defers execution if `task.schedule` is set
  - [ ] 6.3: At the start of the actual execution (inside the scheduled callback):
    - Call `writeTaskState({ taskId: task.id, pid: process.pid, workingDirectory, startTime: new Date().toISOString() })`
  - [ ] 6.4: At the end of execution (in finally block):
    - Call `clearTaskState()`
  - [ ] 6.5: Update CLI `run` command to handle scheduling output:
    - If task is scheduled (not immediate), print `"Task ${task.id} scheduled for ${task.schedule}. Process will wait..."`

- [ ] Task 7: Write unit tests (AC: #1, #2, #3, #4)
  - [ ] 7.1: Create `src/sleep-queue/scheduler.test.ts` using `node:test` and `node:assert`
  - [ ] 7.2: Test: task without schedule → executor called immediately
  - [ ] 7.3: Test: task with `schedule: "23:00"` → executor called after calculated delay (mock `setTimeout`)
  - [ ] 7.4: Test: `HH:MM` in the past → schedules for next day (24h delay)
  - [ ] 7.5: Test: `cancel()` prevents executor from being called
  - [ ] 7.6: Test: invalid schedule format → validation error in parser
  - [ ] 7.7: Test: valid `HH:MM` format → accepted by parser
  - [ ] 7.8: Create `src/engine/force-stop.test.ts`
  - [ ] 7.9: Test: `forceStopRunningTask()` with no state file → returns `{ stopped: false }`
  - [ ] 7.10: Test: `writeTaskState()` + `readTaskState()` round-trip → correct data
  - [ ] 7.11: Test: `clearTaskState()` removes the file
  - [ ] 7.12: Test: force-stop with dead process (ESRCH) → still cleans up state
  - [ ] 7.13: Test: schedule field parsed correctly from YAML task file
  - [ ] 7.14: Build first (`npm run build`), then run `npm test`. All tests must pass

## Dev Notes

- **MVP simplicity**: The scheduler is deliberately simple — `setTimeout` with a calculated delay. No cron library, no persistent job queue, no process daemon. Phase 0 is 1 task/night. The user runs `codyft run --file task.yml` and the process stays alive until execution time. Complex scheduling (multi-task queue, persistent daemon) comes in Epic 6 (Story 6.2).
- **No cron library**: Do NOT install `node-cron`, `cron`, or any scheduling library. Parse only `HH:MM` and simple `M H * * *` cron patterns manually. This avoids dependency bloat for a feature that will be rewritten in Epic 6.
- **Force-stop IPC via file**: The `.codyft/running-task.json` file serves as inter-process communication between the running `codyft run` process and the `codyft stop` command. This is simpler than Unix signals or sockets for cross-platform MVP.
- **PID-based kill**: `process.kill(pid, signal)` works across processes (the `stop` command kills the `run` process). On Windows, `process.kill(pid)` is the only option (no signal support).
- **Git rollback on force-stop**: When force-stopping, the git-manager's `rollback()` + `cleanup()` ensures no partial state is left. The working directory in `/tmp/codyft/{task-id}/` is completely removed.
- **Write-before-action**: The force-stop event is logged in the audit logger BEFORE cleanup actions. Consistent with NFR8 (write-before-network) pattern.
- **Process lifecycle**: The `codyft run` process stays alive while waiting for the scheduled time. This is acceptable for Phase 0 (developer runs it before bed, process sleeps until 23:00). A daemon/service model is out of scope.
- **YAML task file extension**: The `schedule` field is added to the task YAML format:
  ```yaml
  task:
    type: implement
    description: "Add user auth"
    repo: "owner/repo"
    branch_name: "feature/auth"
    schedule: "23:00"        # NEW: optional, HH:MM or cron
  ```

### Project Structure Notes

- `src/sleep-queue/scheduler.ts` — Replace stub `export {}` with `Scheduler` class
- `src/sleep-queue/scheduler.test.ts` — NEW file for scheduler tests
- `src/sleep-queue/types.ts` — MODIFY: add `schedule` to `RawTaskInput`
- `src/sleep-queue/parser.ts` — MODIFY: extract and validate `schedule` field
- `src/types.ts` — MODIFY: add `schedule?: string` to `SleepTask`
- `src/engine/task-state.ts` — NEW file for running task state IPC
- `src/engine/force-stop.ts` — NEW file for force-stop mechanism
- `src/engine/force-stop.test.ts` — NEW file for force-stop tests
- `src/engine/orchestrator.ts` — MODIFY: integrate scheduler and task state tracking
- `src/cli.ts` — MODIFY: add `stop` command, update `run` for scheduling output

### References

- [Source: docs/planning-artifacts/epics.md#Story 2.6] — AC definition (deferred execution, force-stop)
- [Source: docs/planning-artifacts/prd.md#FR-A3] — Deferred execution (night schedule, cron)
- [Source: docs/planning-artifacts/prd.md#FR-A24] — Force-stop running execution (subprocess kill + cleanup)
- [Source: docs/planning-artifacts/prd.md#NFR8] — Write-before-network audit trail
- [Source: runner/src/sleep-queue/scheduler.ts] — Existing stub to replace
- [Source: runner/src/types.ts] — `SleepTask` to extend with `schedule`
- [Source: runner/src/sleep-queue/types.ts] — `RawTaskInput` to extend with `schedule`
- [Source: runner/src/sleep-queue/parser.ts] — Parser to extend with schedule validation
- [Source: docs/implementation-artifacts/2-2-git-manager-isolated-clone-structured-workflow.md] — `rollback()` and `cleanup()` for force-stop
- [Source: docs/implementation-artifacts/2-3-cc-runner-claude-code-cli-wrapper.md] — `abort()` method on cc-runner
- [Source: docs/implementation-artifacts/2-4-execution-modes-review-only-implement.md] — Orchestrator pipeline to integrate scheduler
- [Source: docs/implementation-artifacts/2-5-audit-logger-task-lifecycle.md] — `logForceStop()` for audit trail

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List
