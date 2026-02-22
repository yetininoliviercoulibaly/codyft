# Story 2.2: Git Manager (Isolated Clone & Structured Workflow)

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want the runner to clone my repo into an isolated directory and manage branches automatically,
So that my source project is never touched directly and the git workflow is clean and predictable.

## Acceptance Criteria

1. **Given** a `SleepTask` specifies a `repo` and `branch_name`
   **When** the git-manager prepares the execution environment
   **Then** the repo is cloned into `/tmp/codyft/{task-id}/` (filesystem isolation)
   **And** a new branch `codyft/{task-id}` is created and checked out
   **And** the source project directory is never modified

2. **Given** the agent has completed execution successfully
   **When** the git-manager commits the changes
   **Then** the commit message follows a structured format: `codyft({task-id}): {description}`
   **And** `git push origin codyft/{task-id}` pushes to the remote
   **And** the push target is NEVER `main` or `master`

3. **Given** the task execution completes (success or failure)
   **When** post-execution cleanup runs
   **Then** the isolated clone directory `/tmp/codyft/{task-id}/` is cleaned up
   **And** the cleanup is logged in the audit logger

4. **Given** the Check Gate detects a validation failure (tests, protected paths)
   **When** a rollback is requested
   **Then** the git-manager performs `git reset --hard` to restore the pre-execution state
   **And** the rollback operation is reported back to the caller

## Tasks / Subtasks

- [x]Task 1: Define git-manager types and interfaces (AC: #1, #2, #3, #4)
  - [x]1.1: Create `src/engine/git-manager-types.ts` with:
    - `GitPrepareResult` interface: `{ workingDirectory: string; branch: string; cloneSuccess: boolean; error?: string }`
    - `GitCommitResult` interface: `{ commitHash: string; branch: string; pushed: boolean; error?: string }`
    - `GitCleanupResult` interface: `{ cleaned: boolean; directory: string; error?: string }`
  - [x]1.2: Import `SleepTask` from `../types.js` — DO NOT redefine
  - [x]1.3: Export all types from the file

- [x]Task 2: Implement git command executor utility (AC: #1, #2, #4)
  - [x]2.1: In `src/engine/git-manager.ts`, implement `execGit(args: string[], cwd?: string): { stdout: string; stderr: string; exitCode: number }` — private helper
  - [x]2.2: Use `child_process.execFileSync('git', args, { cwd, encoding: 'utf-8', timeout: 30_000 })` — NOT `execSync` with string command (avoids shell injection)
  - [x]2.3: Wrap in try/catch: capture `stdout`, `stderr`, and `exitCode` from the SpawnSyncReturns object
  - [x]2.4: On timeout (30s per git command), throw with clear message: `"Git command timed out: git ${args.join(' ')}"`
  - [x]2.5: **CRITICAL**: Never log the full git URL if it contains tokens. Sanitize any URL in error messages by replacing `https://<token>@` with `https://***@`
  - [x]2.6: Import `execFileSync` from `node:child_process` — use `execFileSync` (NOT `execSync`) for safety

- [x]Task 3: Implement prepare — isolated clone and branch creation (AC: #1)
  - [x]3.1: Implement `prepare(task: SleepTask): GitPrepareResult` — sync function (uses execFileSync)
  - [x]3.2: Construct clone directory path: `path.join(os.tmpdir(), 'codyft', task.id)` — use `node:os` tmpdir for cross-platform
  - [x]3.3: If directory already exists, remove it first with `fs.rmSync(dir, { recursive: true, force: true })` — stale leftover from crashed previous run
  - [x]3.4: Create parent directories: `fs.mkdirSync(dir, { recursive: true })`
  - [x]3.5: Construct repo URL for clone:
    - If `task.repo` looks like a full URL (starts with `https://` or `git@`), use as-is
    - If `task.repo` is `owner/repo` format, construct `https://github.com/${task.repo}.git` (GitHub default for MVP, FR-A26)
    - If `GITHUB_TOKEN` env var is set, inject into URL: `https://${token}@github.com/${owner}/${repo}.git` for authenticated cloning
  - [x]3.6: Execute `git clone --depth 1 --single-branch <repoUrl> <dir>` — shallow clone for speed (MVP: 1 task, no deep history needed)
  - [x]3.7: Execute `git checkout -b codyft/${task.id}` in the cloned directory — create working branch
  - [x]3.8: **SAFETY CHECK**: Validate that the branch name `codyft/${task.id}` does NOT equal `main` or `master`. Throw if it does (defensive, should never happen with the ID format)
  - [x]3.9: Return `{ workingDirectory: dir, branch: 'codyft/' + task.id, cloneSuccess: true }`
  - [x]3.10: On any failure, return `{ workingDirectory: dir, branch: '', cloneSuccess: false, error: message }` — do NOT throw

- [x]Task 4: Implement commit — structured commit and push (AC: #2)
  - [x]4.1: Implement `commit(task: SleepTask, workingDirectory: string): GitCommitResult` — sync function (uses execFileSync)
  - [x]4.2: Execute `git add -A` in working directory — stage all changes
  - [x]4.3: Check if there are changes to commit: `git diff --cached --quiet` (exit code 0 = no changes, 1 = changes exist)
  - [x]4.4: If no changes, return `{ commitHash: '', branch: 'codyft/' + task.id, pushed: false, error: 'No changes to commit' }`
  - [x]4.5: Construct commit message: `codyft(${task.id}): ${task.description}` — truncate description to 72 chars for subject line
  - [x]4.6: Execute `git commit -m "<message>"` in working directory
  - [x]4.7: Extract commit hash from `git rev-parse HEAD`
  - [x]4.8: **SAFETY CHECK before push**: Verify current branch is NOT `main` or `master` with `git rev-parse --abbrev-ref HEAD`. If branch IS main/master, return error immediately — NEVER push to main
  - [x]4.9: Execute `git push origin codyft/${task.id}` — push to remote
  - [x]4.10: On push failure (auth, network), return result with `pushed: false` and error — do NOT retry in git-manager (retry logic belongs in orchestrator)
  - [x]4.11: Return `{ commitHash, branch: 'codyft/' + task.id, pushed: true }`

- [x]Task 5: Implement rollback — restore pre-execution state (AC: #4)
  - [x]5.1: Implement `rollback(workingDirectory: string): { success: boolean; error?: string }` — sync function
  - [x]5.2: Execute `git reset --hard HEAD` in working directory — discard all changes
  - [x]5.3: Execute `git clean -fd` in working directory — remove untracked files
  - [x]5.4: Return `{ success: true }` on success, `{ success: false, error: message }` on failure
  - [x]5.5: This function is called by the Check Gate (Story 3.x) when validation fails — it does NOT decide when to rollback, only how

- [x]Task 6: Implement cleanup — remove isolated directory (AC: #3)
  - [x]6.1: Implement `cleanup(workingDirectory: string): GitCleanupResult` — sync function (uses rmSync)
  - [x]6.2: Use `fs.rmSync(workingDirectory, { recursive: true, force: true })` — force remove entire directory tree
  - [x]6.3: Verify deletion: check with `fs.existsSync` that the directory is actually gone
  - [x]6.4: Return `{ cleaned: true, directory: workingDirectory }` on success
  - [x]6.5: On failure (permission error, busy file), return `{ cleaned: false, directory: workingDirectory, error: message }` — do NOT throw
  - [x]6.6: **NOTE**: The audit logger call is NOT done inside cleanup itself — the caller (orchestrator) is responsible for logging. The git-manager is a pure git operations module

- [x]Task 7: Create the GitManager class — encapsulate all operations (AC: #1, #2, #3, #4)
  - [x]7.1: Create class `GitManager` in `src/engine/git-manager.ts` wrapping all functions
  - [x]7.2: Constructor: `constructor()` — no dependencies injected for MVP (future: inject logger)
  - [x]7.3: Public methods: `prepare(task)`, `commit(task, workDir)`, `rollback(workDir)`, `cleanup(workDir)`
  - [x]7.4: Private method: `execGit(args, cwd)` — the underlying git executor
  - [x]7.5: Public method: `buildRepoUrl(repo: string): string` — repo URL construction logic (public for testability)
  - [x]7.6: Export class and all types from the module: `export { GitManager }` + re-export types from `git-manager-types.js`
  - [x]7.7: Remove the stub `export {}` — replace entirely with the class

- [x]Task 8: Write unit tests (AC: #1, #2, #3, #4)
  - [x]8.1: Create `src/engine/git-manager.test.ts` using `node:test` and `node:assert`
  - [x]8.2: Test: `buildRepoUrl('owner/repo')` → `https://github.com/owner/repo.git`
  - [x]8.3: Test: `buildRepoUrl('https://github.com/owner/repo.git')` → returns as-is
  - [x]8.4: Test: `buildRepoUrl('git@github.com:owner/repo.git')` → returns as-is
  - [x]8.5: Test: `buildRepoUrl` with `GITHUB_TOKEN` env var → injects token into URL
  - [x]8.6: Test: branch safety check — `codyft/${taskId}` is NOT `main` or `master`
  - [x]8.7: Test: commit message format — `codyft(${taskId}): ${description}` with truncation at 72 chars
  - [x]8.8: Test: commit message with long description truncates correctly
  - [x]8.9: Test: URL sanitization — token in URL replaced with `***` in error messages
  - [x]8.10: Integration test: `prepare()` + `commit()` + `cleanup()` on a real local git repo (create a temp git init repo, not GitHub clone)
    - Create temp dir → `git init` → add a file → commit → verify clone dir structure → cleanup → verify dir removed
  - [x]8.11: Test: `prepare()` with stale directory from previous crash → directory is removed and recreated
  - [x]8.12: Test: `rollback()` restores working directory to HEAD state
  - [x]8.13: Test: `commit()` with no changes → returns `{ pushed: false, error: 'No changes to commit' }`
  - [x]8.14: Use `node:os` `tmpdir()` and `node:fs` for temp directory management in tests
  - [x]8.15: Build first (`npm run build`), then run `npm test`. All tests must pass

## Dev Notes

- **No git library dependency**: Use Node.js built-in `child_process.execFileSync` for git operations. Do NOT install `simple-git`, `isomorphic-git`, or any git library. The MVP only needs ~6 git commands and `execFileSync` is sufficient and avoids dependency bloat.
- **execFileSync, NOT execSync**: Use `execFileSync('git', [...args])` which avoids shell interpretation and is immune to command injection. Never concatenate user input into a shell command string.
- **Clone depth**: Use `--depth 1 --single-branch` for shallow clone. The agent doesn't need full git history to implement code. This significantly speeds up clone time for large repos.
- **GITHUB_TOKEN**: Authentication via token injection in the clone URL: `https://${token}@github.com/owner/repo.git`. The `GITHUB_TOKEN` comes from OpenClaw env vars (Story 1.4, FR-A22). Check `process.env['GITHUB_TOKEN']` at runtime.
- **Branch naming**: The working branch is always `codyft/{task-id}`, e.g. `codyft/codyft-2026-02-20-001`. This is the convention from FR-A26. The push NEVER targets `main` or `master`.
- **Commit message format**: `codyft({task-id}): {description}` — e.g. `codyft(codyft-2026-02-20-001): Add user authentication`. Subject line truncated at 72 chars (git convention).
- **Platform paths**: Use `os.tmpdir()` from `node:os` for cross-platform temp directory (Linux: `/tmp`, Windows: `C:\Users\...\AppData\Local\Temp`). The task IDs use hyphens, which are valid on all platforms.
- **Error handling pattern**: Functions return result objects with optional `error` field instead of throwing. This matches the project's discriminated union pattern from Story 2.1 (`ParseResult`). Only truly unexpected errors (e.g., `execFileSync` throwing on missing git binary) propagate as exceptions.
- **Audit logger integration**: The git-manager does NOT call the audit logger directly. It returns results to the orchestrator, which handles logging. This keeps the git-manager focused on git operations only (single responsibility).
- **Cleanup safety**: `fs.rmSync` with `{ recursive: true, force: true }` is used. The directory path is always under `os.tmpdir()/codyft/`, never outside. Validate the path starts with the expected prefix before deletion.
- **MVP scope**: GitHub only (FR-A26 Phase 0). GitLab/Bitbucket support comes in Epic 6 (Story 6.5). Do NOT add provider abstraction yet — YAGNI.
- **Testing**: For integration tests, create a local git repo with `git init` in tmpdir, add/commit a file, then test clone/branch/commit/cleanup operations against that local repo. No GitHub API calls needed for tests.

### Project Structure Notes

- `src/engine/git-manager.ts` — Replace stub `export {}` with `GitManager` class implementation
- `src/engine/git-manager-types.ts` — NEW file for git-manager-specific types (`GitPrepareResult`, `GitCommitResult`, `GitCleanupResult`)
- `src/engine/git-manager.test.ts` — NEW file for unit + integration tests
- `src/types.ts` — Existing, DO NOT MODIFY. Import `SleepTask` from here
- `src/config/types.ts` — Existing, read-only reference. `ResolvedTaskConfig` has `branch_strategy` and `protected_paths` (used by orchestrator, not directly by git-manager)
- `src/engine/orchestrator.ts` — Existing stub, will consume `GitManager` in Story 2.4. NOT modified in this story
- `src/engine/check-gate.ts` — Existing stub, will call `rollback()` in Epic 3. NOT modified in this story
- `src/logger/audit-logger.ts` — Existing stub, NOT called from git-manager (caller responsibility)

### References

- [Source: docs/planning-artifacts/epics.md#Story 2.2] — AC definition and epic context
- [Source: docs/planning-artifacts/architecture.md#Pilier B - Night Engine] — Git clone isolation, branch workflow, commit & PR
- [Source: docs/planning-artifacts/prd.md#FR-A7] — Isolated process execution `/tmp/codyft/{task-id}/`
- [Source: docs/planning-artifacts/prd.md#FR-A26] — Structured git workflow (branch `codyft/{task-id}`, commit format, cleanup)
- [Source: runner/src/types.ts] — `SleepTask` interface (id, repo, branch_name, description)
- [Source: runner/src/config/types.ts] — `ResolvedTaskConfig` with `branch_strategy`, `protected_paths`
- [Source: runner/src/engine/agents/agent-runner.ts] — `AgentConfig.workingDirectory` consumed by cc-runner
- [Source: docs/implementation-artifacts/2-1-yaml-task-parser-sleep-queue-mvp.md] — Previous story, parser produces `SleepTask` consumed here
- [Source: docs/implementation-artifacts/1-3-agnostic-abstractions-agentrunner-adapters-modes.md] — AgentRunner interface uses `workingDirectory`

## Dev Agent Record

### Agent Model Used

Claude Opus 4 (via Claude Code)

### Debug Log References

- Test failures (4): `buildRepoUrl` treated local Windows paths as `owner/repo` format → added absolute path detection (`/` or `C:\` prefix).
- Test failure (1): Windows CRLF line endings in rollback test assertion → normalized with `.replace(/\r\n/g, '\n')`.

### Completion Notes List

- Task 1: Created `git-manager-types.ts` with `GitPrepareResult`, `GitCommitResult`, `GitRollbackResult`, `GitCleanupResult` interfaces. SleepTask imported from `../types.js`.
- Task 2: Implemented `execGit()` private method using `execFileSync` (NOT `execSync`). Captures stdout/stderr/exitCode, detects timeouts (SIGTERM/killed), sanitizes token URLs in error messages. `sanitizeUrl` exported for testability.
- Task 3: Implemented `prepare()` — constructs clone dir under `os.tmpdir()/codyft/{task.id}`, cleans stale dirs, builds repo URL (supports `owner/repo`, HTTPS URLs, SSH URLs, local paths, GITHUB_TOKEN injection), shallow clones (`--depth 1 --single-branch`), creates `codyft/{task.id}` branch. Safety check blocks protected branch names. Sets git `user.email`/`user.name` in cloned repo.
- Task 4: Implemented `commit()` — stages all changes (`git add -A`), detects no-changes via `git diff --cached --quiet`, formats commit message via `formatCommitMessage()` truncated to 72 chars, extracts commit hash, safety-checks current branch before push, pushes to remote.
- Task 5: Implemented `rollback()` — `git reset --hard HEAD` + `git clean -fd`. Returns `GitRollbackResult`.
- Task 6: Implemented `cleanup()` — validates path prefix under `tmpdir()/codyft/` before deletion. `rmSync` with force+recursive, verifies deletion with `existsSync`. Returns `GitCleanupResult`.
- Task 7: Created `GitManager` class encapsulating all methods. Private: `execGit`. Public: `buildRepoUrl`, `formatCommitMessage`, `prepare`, `commit`, `rollback`, `cleanup`. Re-exports types from `git-manager-types.js`.
- Task 8: Created 13 unit/integration tests covering: `buildRepoUrl` (4 tests), `formatCommitMessage` (2 tests), `sanitizeUrl` (2 tests), full lifecycle (prepare+commit+cleanup), stale dir cleanup, rollback restore, cleanup path safety, no-changes commit. All 101 tests pass (88 existing + 13 new).

### Change Log

| Date       | Change | Reason |
|------------|--------|--------|
| 2026-02-22 | Implemented GitManager class with prepare, commit, rollback, cleanup operations. Created git-manager-types.ts and 12 integration/unit tests. | Story 2.2 — Tasks 1-8 |
| 2026-02-22 | Code Review #1: Exported `sanitizeUrl`, extracted `formatCommitMessage()` as public method, removed dead test helpers (createLocalRepo, createRepoWithRemote), added path prefix validation in `cleanup()`, added `GitRollbackResult` named type, `prepare()` now sets git user.email/user.name, removed test 8.6 (redundant with integration), added cleanup safety test. 101/101 tests pass. | Review fixes: 5 MEDIUM + 2 LOW |

### File List

| File | Action | Description |
|------|--------|-------------|
| `runner/src/engine/git-manager-types.ts` | Created | Git manager result types: GitPrepareResult, GitCommitResult, GitRollbackResult, GitCleanupResult |
| `runner/src/engine/git-manager.ts` | Modified | Full GitManager class: execGit, buildRepoUrl, formatCommitMessage, prepare (with git config), commit, rollback, cleanup (with path validation). Exports sanitizeUrl |
| `runner/src/engine/git-manager.test.ts` | Created | 13 unit + integration tests covering all 4 ACs |
