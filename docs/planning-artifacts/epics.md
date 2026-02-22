---
stepsCompleted:
  - "step-01-validate-prerequisites"
  - "step-02-design-epics"
  - "step-03-create-stories"
inputDocuments:
  - "docs/planning-artifacts/prd.md"
  - "docs/planning-artifacts/architecture.md"
  - "docs/planning-artifacts/ux-design-specification.md"
  - "docs/codyft-reference.md"
  - "docs/codyft-prd-for-architect.md"
---

# codyft - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for codyft, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

#### Bloc A — Runner MVP (Phase 0-1)

**Task Input & Scheduling:**

- FR-A1: Users create a coding task via structured YAML file (1 task/night for Phase 0)
- FR-A2: Users specify the target repository and branch
- FR-A3: Users can defer execution (night schedule, cron scheduling)

**Dual-Mode Execution:**

- FR-A4: The runner executes in **Standalone Mode** by default — local API keys, no SaaS dependency
- FR-A5: Agnostic abstractions — AgentRunner interface, adapters (openclaw-adapter.ts / standalone-adapter.ts), modes (standalone.ts / gateway.ts)
- FR-A6: Abstract AgentRunner interface definition — MVP: Claude Code CLI (cc-runner) as default implementation

**Agent Execution & Isolation:**

- FR-A7: The system executes an agent in an isolated process (clone into `/tmp/codyft/{task-id}/`)
- FR-A8: The system enforces execution time limits (configurable timeout, default 45min)
- FR-A9: The system executes the agent in "Review-Only" mode (read-only, trust funnel)
- FR-A10: The system executes the agent in "Implement" mode
- FR-A11: The system detects and interrupts agent infinite loops (stdout patterns, token burn without progress)

**Quality & Safety (Check Gate):**

- FR-A12: The system runs automated tests on modified code (MVP: tests only)
- FR-A13: The system auto-rollbacks modifications if validation fails
- FR-A14: The system detects modifications on protected paths and forces rollback
- FR-A15: The system creates a remote Pull Request on success (never on `main` — always `codyft/{task-id}`)

**Configuration 3 Levels & Presets:**

- FR-A16: The system loads configuration with 3-level inheritance: Global > Project > Task
- FR-A17: Users apply behavior presets (`conservative` only in MVP, `balanced`/`yolo` in Phase 1)
- FR-A18: Users define protected paths, budgets, timeouts, and merge policy per project
- FR-A19: Users can override config at the task level (YAML inline)

**OpenClaw Integration:**

- FR-A20: The runner is an **OpenClaw skill** — installable via `openclaw skill install codyft`
- FR-A21: OpenClaw adapter (messaging IN/OUT via openclaw-adapter.ts)
- FR-A22: OpenClaw provides the secrets system (encrypted environment variables, never in `codyft.config.yml`)

**Feedback Loop:**

- FR-A23: Users receive a Morning Report via OpenClaw → Telegram (status, costs in €/$, PR link)
- FR-A24: Users can force-stop a running execution (subprocess kill + cleanup)
- FR-A25: Audit logger local (`.codyft/run.log`, write-before-network — tamper-proof client-side audit trail)
- FR-A26: Structured git workflow (branch `codyft/{task-id}`, structured commit format, post-execution cleanup)

**Distribution:**

- FR-A27: Docker self-install script (docker-compose.yml for OpenClaw + Codyft + config)

#### Bloc B — Runner V2 (Phase 3)

**Advanced Task Input:**

- FR-B1: Users create tasks in natural language via messaging (NLP parsing)
- FR-B2: The system queues and prioritizes multiple tasks (full Sleep Queue)

**Advanced Check Gate:**

- FR-B3: The system runs static analysis tools (linters, typecheckers)
- FR-B4: The system asks the agent to self-review its own modifications (AI self-review)

**Interactive Messaging Actions:**

- FR-B5: Users trigger PR merge from messaging ("merge 1")
- FR-B6: Users cancel a PR via messaging ("abandonne 2")
- FR-B7: Users request task diff via messaging ("diff 2")

**Extended Platform Support:**

- FR-B8: WhatsApp and Discord support via OpenClaw channels
- FR-B9: GitLab and Bitbucket support (beyond GitHub only)

#### Bloc C — SaaS Dashboard (Phase 2)

**Gateway Mode:**

- FR-C1: The runner can switch to **Gateway Mode** — LLM requests transit via SaaS .NET (Zero-Secret)
- FR-C2: The system caps API cost per execution via the Gateway (Cost-Cap engine)

**Dashboard Analytics & FinOps:**

- FR-C3: Users view task history on the web dashboard
- FR-C4: Users visualize FinOps metrics (tokens, costs, trends — Stripe-style)
- FR-C5: Users configure projects via the web UI (budget sliders, timeouts, presets)

**Programmatic Integration:**

- FR-C6: External systems trigger tasks via REST API endpoints (OpenAPI 3.1)
- FR-C7: The system extracts task parameters from an external webhook payload

### NonFunctional Requirements

- NFR1: Performance (Dashboard) — Main summary view renders in < 1.5s (95th percentile)
- NFR2: Performance (Webhooks) — Async request acknowledgment in < 500ms
- NFR3: Security (Zero-Secret) — No API key stored in plaintext; secrets via OpenClaw (standalone) or SaaS Gateway (gateway mode)
- NFR4: Security (Filesystem Isolation) — Each task executed in an isolated clone (`/tmp/codyft/{task-id}/`). Source project files are never directly accessible to the agent — filesystem-level isolation, not network
- NFR5: Security (Audit DB) — All token billing immutably traced in database (SaaS)
- NFR6: Reliability — On agent crash, Git state restoration (`git reset --hard`) + async error signaling
- NFR7: Scalability — Phase 0-1: 1 runner/1 task per night. Phase 2: SaaS backend handles 100+ concurrent runners. Phase 3: target 1,000+ runners
- NFR8: Audit Logger Local — The runner MUST persist a transactional log to disk (`.codyft/run.log`) BEFORE any network send — tamper-proof client-side audit trail
- NFR9: cc-runner Robustness — Strip ANSI, non-interactive mode, forced UTF-8, timeout + kill signal, limited buffer, 1x retry on subprocess crash

### Additional Requirements

**From Architecture:**

- Starter Templates: 3 selected starters — Next.js 15 (frontend), .NET 10 Hexagonal Web API (backend), TS CLI starter (runner)
- Data Architecture: PostgreSQL + EF Core 10, Redis Pub/Sub, SignalR (WebSockets)
- Auth: ASP.NET Core Identity + JWT (dashboard) + OAuth 2.0 Device Authorization Grant (CLI gateway)
- API contracts: RESTful + OpenAPI 3.1 as source of truth for TS type generation
- Strict naming patterns: C# PascalCase, JSON/TS camelCase, PostgreSQL snake_case
- Error format: RFC 7807 (Problem Details) strict
- Hexagonal Architecture: Naked POCO Domain entities, Fluent API only in Infrastructure

**From UX Design:**

- Desktop-first web app with responsive "Glance" mobile view
- "Night/Sleep-Coding" theme: premium dark mode
- Visual configuration: dynamic sliders for budgets and timeouts
- Visual agent timeline (CLI logs → graphical timeline)
- "FinOps" experience: Stripe-style token consumption display
- UX Principles: Safety over Speed, FinOps Clarity, No Black Box
- Trust Analysis: understand in < 5 seconds if a task succeeded or failed

**From Reference Document:**

- Secrets management via OpenClaw Gateway (never in config YAML)
- Automatic log masking of tokens/secrets
- Mode Pair (V2): user takeover with WIP commit and context handoff
- Docker self-install stack (OpenClaw + Codyft + config)
- Automated install script for managed hosting

### FR Coverage Map

FR-A1:  Epic 2 - YAML task creation (1 task/night Phase 0)
FR-A2:  Epic 2 - Target repo & branch specification
FR-A3:  Epic 2 - Deferred execution / cron scheduling
FR-A4:  Epic 1 - Standalone mode by default (local API keys, no SaaS)
FR-A5:  Epic 1 - Agnostic abstractions (AgentRunner interface, adapters, modes)
FR-A6:  Epic 1 - Abstract AgentRunner interface definition (cc-runner as MVP impl)
FR-A7:  Epic 2 - Isolated process execution (/tmp/codyft/{task-id}/)
FR-A8:  Epic 2 - Configurable timeout (default 45min)
FR-A9:  Epic 2 - Review-Only mode execution (read-only, trust funnel)
FR-A10: Epic 2 - Implement mode execution
FR-A11: Epic 3 - Intelligent loop detection (stdout patterns, token burn without progress)
FR-A12: Epic 3 - Automated test execution (MVP: tests only)
FR-A13: Epic 3 - Auto-rollback on validation failure
FR-A14: Epic 3 - Protected paths detection & forced rollback
FR-A15: Epic 3 - Remote PR creation (never on main, always codyft/{task-id})
FR-A16: Epic 1 - 3-level config inheritance (Global > Project > Task)
FR-A17: Epic 1 - Behavior presets (conservative MVP, balanced/yolo Phase 1)
FR-A18: Epic 1 - Per-project settings (paths, budgets, timeouts, merge policy)
FR-A19: Epic 1 - Task-level config override (YAML inline)
FR-A20: Epic 1 - OpenClaw skill (openclaw skill install codyft)
FR-A21: Epic 1 - OpenClaw adapter (messaging IN/OUT via openclaw-adapter.ts)
FR-A22: Epic 1 - OpenClaw secrets system (encrypted env vars, never in config)
FR-A23: Epic 4 - Morning Report via Telegram (status, costs €/$, PR link)
FR-A24: Epic 2 - Force-stop running execution (subprocess kill + cleanup)
FR-A25: Epic 2 - Audit logger local (.codyft/run.log, write-before-network)
FR-A26: Epic 2 - Structured git workflow (branch codyft/{id}, commit format, cleanup)
FR-A27: Epic 1 - Docker self-install script (docker-compose.yml for OpenClaw + Codyft)
FR-B1:  Epic 6 - Natural language task creation (NLP parsing)
FR-B2:  Epic 6 - Multi-task queue & prioritization (full Sleep Queue)
FR-B3:  Epic 6 - Static analysis (linters, typecheckers)
FR-B4:  Epic 6 - AI self-review
FR-B5:  Epic 6 - PR merge from messaging ("merge 1")
FR-B6:  Epic 6 - PR cancel from messaging ("abandonne 2")
FR-B7:  Epic 6 - Task diff from messaging ("diff 2")
FR-B8:  Epic 6 - WhatsApp & Discord support via OpenClaw
FR-B9:  Epic 6 - GitLab & Bitbucket support
FR-C1:  Epic 5 - Gateway Mode (Zero-Secret, LLM via SaaS .NET)
FR-C2:  Epic 5 - Cost-Cap engine via Gateway
FR-C3:  Epic 5 - Task history web dashboard
FR-C4:  Epic 5 - FinOps metrics visualization (Stripe-style)
FR-C5:  Epic 5 - Web UI project configuration (sliders, presets)
FR-C6:  Epic 5 - REST API for external task triggers (OpenAPI 3.1)
FR-C7:  Epic 5 - Webhook payload extraction

**NFRs addressed across epics:**
- NFR4, NFR8, NFR9 → Epic 2 (filesystem isolation, audit logger, cc-runner robustness)
- NFR3, NFR6 → Epic 3 (zero-secret in standalone, reliability/git restore)
- NFR1, NFR2, NFR5, NFR7 → Epic 5 (dashboard perf, webhooks, audit DB, scalability)

## Epic List

### Epic 1: Project Scaffolding & Runner Foundation
The user has an initialized CLI runner (OpenClaw skill), with the complete project structure, 3-level configuration system, presets, functional Standalone mode, agnostic abstractions (AgentRunner, adapters, modes), and a Docker self-install script for bootstrapping the full stack on a VPS.
**FRs covered:** FR-A4, FR-A5, FR-A6, FR-A16, FR-A17, FR-A18, FR-A19, FR-A20, FR-A21, FR-A22, FR-A27

### Epic 2: Single Task Execution (Night Engine Core)
The user submits 1 YAML task and the runner executes it end-to-end: isolated clone with structured git workflow, Claude Code agent execution, captured result, audit logged to disk. Force-stop available. Review-Only and Implement modes both functional.
**FRs covered:** FR-A1, FR-A2, FR-A3, FR-A7, FR-A8, FR-A9, FR-A10, FR-A24, FR-A25, FR-A26

### Epic 3: Quality Gate & Safe Delivery
After execution, the system validates code (tests), detects protected path violations, auto-rollbacks if needed, detects infinite loops (stdout patterns, tokens without progress), and pushes a clean PR. The user has confidence their code is safe.
**FRs covered:** FR-A11, FR-A12, FR-A13, FR-A14, FR-A15

### Epic 4: Morning Report & Feedback Loop
The user receives an actionable report on Telegram in the morning (status, costs in €/$, PR link). The complete cycle "task in the evening → report in the morning" is operational.
**FRs covered:** FR-A23

### Epic 5: SaaS Dashboard & Gateway Mode
The user accesses a web dashboard (history, Stripe-style FinOps, visual config). The runner can switch to Gateway Mode (Zero-Secret, Cost-Cap). External systems can trigger tasks via API.
**FRs covered:** FR-C1, FR-C2, FR-C3, FR-C4, FR-C5, FR-C6, FR-C7

### Epic 6: Advanced Runner (V2)
The user creates tasks in natural language, the system manages a multi-task queue, the Check Gate integrates linters/AI self-review, and interactive actions are available from messaging. Extended support (WhatsApp, GitLab).
**FRs covered:** FR-B1, FR-B2, FR-B3, FR-B4, FR-B5, FR-B6, FR-B7, FR-B8, FR-B9

## Epic 1: Project Scaffolding & Runner Foundation

The user has an initialized CLI runner (OpenClaw skill), with the complete project structure, 3-level configuration system, presets, functional Standalone mode, agnostic abstractions (AgentRunner, adapters, modes), and a Docker self-install script for bootstrapping the full stack on a VPS.

### Story 1.1: Initialize OpenClaw Skill Project

As a developer,
I want a fully scaffolded TypeScript CLI project registered as an OpenClaw skill,
So that I have a working foundation to build the Codyft runner upon.

**Acceptance Criteria:**

**Given** the developer runs the TS CLI starter initialization
**When** the project scaffolding completes
**Then** the following structure exists: `package.json` (with `openclaw-skill` type, `bin` pointing to `cli.ts`), `tsconfig.json` (strict mode), `SKILL.md` (OpenClaw manifest), `src/index.ts` (OpenClaw entry point), `src/cli.ts` (standalone CLI entry point)
**And** `npm run build` compiles without errors
**And** `openclaw skill install codyft` recognizes the skill via SKILL.md
**And** both entry points (`index.ts` and `cli.ts`) bootstrap the application and exit cleanly when invoked with no arguments

### Story 1.2: Configuration System (3-Level Inheritance)

As a developer,
I want a configuration system that merges settings across 3 levels (Global > Project > Task),
So that I can define default behaviors globally and override them per project or per task.

**Acceptance Criteria:**

**Given** a `codyft.config.yml` file exists with a `defaults` section
**When** the config loader reads the file
**Then** it returns a resolved config object with all default values applied

**Given** a `projects.deleggo` section exists in the config file
**When** the config loader resolves config for project "deleggo"
**Then** project-level values override global defaults (e.g., `autonomy: conservative` overrides `autonomy: balanced`)
**And** global values not overridden are preserved

**Given** a task-level YAML inline override specifies `max_duration_hours: 1`
**When** the config loader resolves config for that task
**Then** the task-level value overrides both project and global values
**And** a `ResolvedTaskConfig` object is returned with the fully merged configuration

**Given** the preset `conservative` is selected
**When** the config loader applies the preset
**Then** the resolved config includes: `merge: never-auto`, `branch_strategy: feature-branch`, `on_failure: notify-and-wait`
**And** the preset `conservative` is the only available preset in MVP

### Story 1.3: Agnostic Abstractions (AgentRunner, Adapters, Modes)

As a developer,
I want abstract interfaces for agent execution, messaging adapters, and execution modes,
So that the Night Engine core is decoupled from specific implementations and supports future agents, channels, and modes.

**Acceptance Criteria:**

**Given** the `AgentRunner` interface is defined in `src/engine/agents/agent-runner.ts`
**When** a developer implements a new agent
**Then** they implement `execute(task: SleepTask, config: AgentConfig): Promise<AgentResult>`, `review(paths: string[], config: ReviewConfig): Promise<ReviewResult>`, and `abort(): Promise<void>`
**And** the cc-runner (`src/engine/agents/cc-runner.ts`) is the default implementation (stub for now, full implementation in Epic 2)

**Given** the adapter interfaces are defined in `src/adapters/`
**When** the runner is invoked via OpenClaw
**Then** `openclaw-adapter.ts` handles messaging IN/OUT
**And** when invoked via CLI, `standalone-adapter.ts` handles console/file output

**Given** the mode interfaces are defined in `src/modes/`
**When** the runner operates in Standalone mode
**Then** `standalone.ts` provides direct LLM API calls using local keys
**And** `gateway.ts` exists as a stub (full implementation in Epic 5)
**And** the Night Engine calls the mode interface without knowing which mode is active

### Story 1.4: OpenClaw Adapter & Secrets Integration

As a developer,
I want the OpenClaw adapter to receive incoming task messages and send outgoing notifications via Telegram,
So that the runner can be triggered and can communicate results through the user's preferred messaging channel.

**Acceptance Criteria:**

**Given** the OpenClaw skill receives a message from Telegram
**When** `openclaw-adapter.ts` processes the incoming message
**Then** it extracts the raw task input and passes it to the Sleep Queue parser
**And** acknowledges receipt back to the user via OpenClaw

**Given** the runner needs to send a notification (e.g., task started, error alert)
**When** `openclaw-adapter.ts` sends an outgoing message
**Then** the message is delivered via OpenClaw → Telegram channel
**And** the message contains no secrets or API keys (log masking enforced)

**Given** the runner needs API credentials (Anthropic key, GitHub token)
**When** it requests secrets at runtime
**Then** secrets are injected via OpenClaw encrypted environment variables
**And** secrets are NEVER read from `codyft.config.yml`
**And** secrets are NEVER logged in plaintext (masked as `***` in all log output)

### Story 1.5: Docker Self-Install Script

As a developer,
I want a single-command Docker installation that sets up OpenClaw + Codyft + config,
So that I can get the full stack running on my VPS without manual setup.

**Acceptance Criteria:**

**Given** the developer runs `docker compose up -d` from the `docker/` directory
**When** the Docker Compose stack starts
**Then** it provisions: OpenClaw Gateway, Codyft runner skill, Redis (for state/pubsub), and default `codyft.config.yml`
**And** images are multi-arch (amd64 + arm64)

**Given** the stack is running for the first time
**When** the health check runs
**Then** it verifies: OpenClaw is reachable, Codyft skill is registered, Telegram bot is configured (via interactive guide or env var), and Git/Node.js prerequisites are met
**And** a test task is available to run for end-to-end validation

**Given** the developer doesn't have a VPS and runs locally
**When** they use the same Docker Compose file
**Then** the stack runs identically on their local machine for testing before VPS deployment

## Epic 2: Single Task Execution (Night Engine Core)

The user submits 1 YAML task and the runner executes it end-to-end: isolated clone with structured git workflow, Claude Code agent execution, captured result, audit logged to disk. Force-stop available. Review-Only and Implement modes both functional.

### Story 2.1: YAML Task Parser (Sleep Queue MVP)

As a developer,
I want to define a coding task in a structured YAML file,
So that the runner can parse it into a `SleepTask` and know what to execute.

**Acceptance Criteria:**

**Given** a YAML file contains a task with fields: `type`, `description`, `repo`, `branch_name`, and optional config overrides
**When** the Sleep Queue parser reads the file
**Then** it produces a valid `SleepTask` object with `status: queued`, a generated `id` (format `codyft-YYYY-MM-DD-NNN`), and the specified `repo` and `branch_name`
**And** the task-level config overrides are merged via the 3-level config system (Story 1.2)

**Given** the YAML file contains invalid or missing required fields
**When** the parser attempts to read it
**Then** it returns a clear validation error specifying which fields are missing or malformed
**And** no task is queued

### Story 2.2: Git Manager (Isolated Clone & Structured Workflow)

As a developer,
I want the runner to clone my repo into an isolated directory and manage branches automatically,
So that my source project is never touched directly and the git workflow is clean and predictable.

**Acceptance Criteria:**

**Given** a `SleepTask` specifies a `repo` and `branch_name`
**When** the git-manager prepares the execution environment
**Then** the repo is cloned into `/tmp/codyft/{task-id}/` (filesystem isolation)
**And** a new branch `codyft/{task-id}` is created and checked out
**And** the source project directory is never modified

**Given** the agent has completed execution successfully
**When** the git-manager commits the changes
**Then** the commit message follows a structured format: `codyft({task-id}): {description}`
**And** `git push origin codyft/{task-id}` pushes to the remote
**And** the push target is NEVER `main` or `master`

**Given** the task execution completes (success or failure)
**When** post-execution cleanup runs
**Then** the isolated clone directory `/tmp/codyft/{task-id}/` is cleaned up
**And** the cleanup is logged in the audit logger

### Story 2.3: cc-runner (Claude Code CLI Wrapper)

As a developer,
I want the runner to execute Claude Code CLI as a subprocess with robust error handling,
So that the agent can code autonomously while the runner captures output and handles edge cases.

**Acceptance Criteria:**

**Given** a `SleepTask` of type `implement` is ready for execution
**When** the cc-runner launches Claude Code CLI
**Then** it runs with flags: `--dangerously-skip-permissions`, `--no-interactive`, `--model sonnet`, `--max-turns 50`
**And** the subprocess environment forces `LANG=en_US.UTF-8`
**And** ANSI escape codes are stripped from stdout before parsing
**And** stdout/stderr are captured in a buffer with a configurable size limit (truncation preserving start/end)

**Given** the subprocess runs longer than the configured timeout (default 45min)
**When** the timeout is reached
**Then** a kill signal is sent to the subprocess
**And** cleanup is performed (partial state logged)
**And** the task status is set to `failed` with reason `timeout`

**Given** the subprocess crashes unexpectedly
**When** the cc-runner catches the error
**Then** it retries exactly once
**And** if the retry also fails, the task status is set to `failed` with the captured error details
**And** the exit code, stdout, and stderr are logged

### Story 2.4: Execution Modes (Review-Only & Implement)

As a developer,
I want the runner to support both Review-Only and Implement execution modes,
So that I can start with zero-risk code review before trusting the agent to modify my code.

**Acceptance Criteria:**

**Given** a `SleepTask` has `type: review-only`
**When** the Night Engine orchestrator executes the task
**Then** the cc-runner is invoked with a review-focused prompt (analyze PRs, identify bugs, suggest improvements)
**And** NO `git add`, `git commit`, or `git push` operations are performed
**And** the review output is captured as structured analysis (issues, confidence level, suggestions)

**Given** a `SleepTask` has `type: implement`
**When** the Night Engine orchestrator executes the task
**Then** the cc-runner is invoked with the implementation prompt from the task description
**And** upon completion, the git workflow (commit, push) proceeds as defined in Story 2.2

**Given** a `SleepTask` has `type: review-only`
**When** the agent attempts to modify files (safety check)
**Then** no file modifications are persisted
**And** the task result captures the review analysis only

### Story 2.5: Audit Logger & Task Lifecycle

As a developer,
I want all task execution events logged to a local file before any network operation,
So that I have a tamper-proof audit trail even if the network fails.

**Acceptance Criteria:**

**Given** a task transitions to any status (`queued`, `running`, `success`, `partial`, `failed`, `skipped`)
**When** the audit logger records the event
**Then** it writes to `.codyft/run.log` BEFORE any network send (webhook, notification)
**And** each log entry includes: timestamp, task ID, status, duration, token count, cost estimate, and error details if applicable

**Given** the log entry contains sensitive data (API keys, tokens)
**When** the audit logger formats the entry
**Then** all secrets are masked as `***`
**And** the log file uses append-only mode (no overwrite of previous entries)

**Given** the `.codyft/` directory does not exist
**When** the audit logger initializes
**Then** it creates the directory and the `run.log` file
**And** logs the initialization event

### Story 2.6: Deferred Execution & Force-Stop

As a developer,
I want to schedule task execution for a specific time and be able to force-stop a running task,
So that I can queue work for the night and maintain control over runaway executions.

**Acceptance Criteria:**

**Given** a task YAML includes a `schedule` field (e.g., `"23:00"` or cron expression)
**When** the scheduler processes the task
**Then** the task remains `queued` until the scheduled time
**And** execution begins automatically at the specified time

**Given** no `schedule` field is specified
**When** the scheduler processes the task
**Then** execution begins immediately

**Given** a task is currently `running`
**When** the user triggers a force-stop command (via CLI or OpenClaw message)
**Then** a kill signal is sent to the agent subprocess
**And** the git state is restored (`git reset --hard` on the working branch)
**And** the task status is set to `failed` with reason `force-stopped`
**And** the force-stop event is logged in the audit logger BEFORE any notification is sent

## Epic 3: Quality Gate & Safe Delivery

After execution, the system validates code (tests), detects protected path violations, auto-rollbacks if needed, detects infinite loops (stdout patterns, tokens without progress), and pushes a clean PR. The user has confidence their code is safe.

### Story 3.1: Automated Test Execution (Check Gate MVP)

As a developer,
I want the runner to automatically execute my project's test suite after the agent finishes coding,
So that I know the modified code doesn't break existing functionality.

**Acceptance Criteria:**

**Given** an agent has completed execution on a task of type `implement`
**When** the Check Gate runs
**Then** it detects the project type and executes the appropriate test command (`npm test`, `dotnet test`, or custom script from config)
**And** the test results are captured: passed count, failed count, skipped count
**And** the overall result is `pass` (0 failures) or `fail` (1+ failures)

**Given** the project has no test command configured and no detectable test runner
**When** the Check Gate runs
**Then** the test check is skipped with a warning logged
**And** the task proceeds to the next validation step

**Given** the test command itself crashes or times out
**When** the Check Gate handles the error
**Then** the check result is `fail` with the error details captured
**And** the task does not proceed to PR creation

### Story 3.2: Protected Paths Detection & Auto-Rollback

As a developer,
I want the runner to detect when the agent has modified protected files and automatically rollback those changes,
So that critical files (domain core, .env, docker-compose.prod) are never altered by the agent.

**Acceptance Criteria:**

**Given** the project config defines `protected_paths` as glob patterns (e.g., `src/core/domain/**`, `.env*`)
**When** the Check Gate inspects the git diff after agent execution
**Then** it identifies all modified files that match any protected path pattern

**Given** one or more protected paths have been violated
**When** the Check Gate detects the violation
**Then** a `git reset --hard` is performed to restore the original state of ALL changes
**And** the task status is set to `failed` with reason `protected-paths-violated`
**And** the list of violated paths is included in the task result
**And** the rollback event is logged in the audit logger

**Given** no protected paths are violated
**When** the Check Gate completes this check
**Then** the task proceeds to the next validation step

### Story 3.3: Validation Failure Rollback & Behavior Policy

As a developer,
I want the runner to automatically rollback changes when any validation fails, and to follow my configured failure behavior policy,
So that my codebase is always left in a clean state and the runner responds to failures as I've configured.

**Acceptance Criteria:**

**Given** the Check Gate reports a `fail` result (tests failed, protected paths violated, or any check failure)
**When** the rollback policy is triggered
**Then** `git reset --hard` restores the working branch to its pre-execution state
**And** the task status is set to `failed` with the specific failure reason
**And** the rollback is logged in the audit logger BEFORE any notification

**Given** the config `on_failure` is set to `skip-and-continue`
**When** a task fails
**Then** the failure is logged and the runner proceeds to the next task in the queue (when multi-task is available in V2)

**Given** the config `on_failure` is set to `stop-all`
**When** a task fails
**Then** the runner halts all execution and sends an alert notification

**Given** the config `on_failure` is set to `notify-and-wait`
**When** a task fails
**Then** the runner pauses execution and sends an alert notification, waiting for user input to continue or abort

### Story 3.4: PR Creation & Intelligent Loop Detection

As a developer,
I want the runner to create a remote Pull Request when all checks pass, and to detect when the agent is stuck in a loop,
So that I wake up to a reviewable PR and the runner doesn't waste tokens on unproductive cycles.

**Acceptance Criteria:**

**Given** all Check Gate validations pass (tests green, no protected path violations)
**When** the PR creation step runs
**Then** the runner creates a PR on GitHub from branch `codyft/{task-id}` targeting the configured base branch
**And** the PR title follows the format: `codyft: {task description}`
**And** the PR body includes: task summary, files changed count, test results, token usage, and cost estimate
**And** the PR is created as a draft (if supported by the GitHub API config)

**Given** the agent's stdout shows repetitive patterns (same error repeated 3+ times, or identical output blocks)
**When** the intelligent loop detector analyzes the output
**Then** it flags the execution as `suspected-loop`
**And** the agent is interrupted via the force-stop mechanism
**And** the task status is set to `failed` with reason `infinite-loop-detected`
**And** the partial output is preserved in the audit log for debugging

**Given** the token consumption exceeds the configured `max_tokens_per_night` without corresponding code changes
**When** the loop detector evaluates token burn rate vs. progress
**Then** it flags the execution as `token-burn-without-progress`
**And** the agent is interrupted

## Epic 4: Morning Report & Feedback Loop

The user receives an actionable report on Telegram in the morning (status, costs in €/$, PR link). The complete cycle "task in the evening → report in the morning" is operational.

### Story 4.1: Morning Report Generation

As a developer,
I want the runner to generate a structured summary report after all tasks complete,
So that I can understand in seconds what happened overnight without opening a terminal.

**Acceptance Criteria:**

**Given** one or more tasks have completed execution (success, partial, or failed)
**When** the Morning Report generator runs
**Then** it produces a `MorningReport` object containing: timestamp, list of task summaries (status, files changed, test results, PR link), total tokens consumed, total cost in USD and EUR (`total_cost_display` format: `"~$4.20 (~€3.90)"`), and total duration

**Given** a task succeeded with all checks passing
**When** it appears in the Morning Report
**Then** it shows: task description, files changed count, test results (passed/total), and the PR link

**Given** a task failed (rollback, timeout, loop, protected paths)
**When** it appears in the Morning Report
**Then** it shows: task description, failure reason, and a summary of what was attempted

**Given** a task was in review-only mode
**When** it appears in the Morning Report
**Then** it shows: the structured review analysis (issues found, confidence level, suggestions per PR)

### Story 4.2: Telegram Delivery via OpenClaw

As a developer,
I want the Morning Report delivered to my Telegram via OpenClaw at the end of the execution window,
So that I have an actionable summary waiting for me when I wake up.

**Acceptance Criteria:**

**Given** the Morning Report has been generated
**When** the reporting module sends it via the OpenClaw adapter
**Then** the report is formatted as a readable Telegram message with emoji status indicators (success/warning/failure), cost summary, and token usage
**And** the message is delivered via OpenClaw → Telegram channel

**Given** the report exceeds Telegram's message size limit
**When** the formatter prepares the message
**Then** it truncates intelligently (keeping status summary and costs, trimming detailed descriptions)
**And** appends a note: "Full report available in .codyft/run.log"

**Given** the OpenClaw delivery fails (network error, channel misconfigured)
**When** the adapter catches the error
**Then** the error is logged in the audit logger
**And** the Morning Report content is preserved in `.codyft/run.log` as fallback
**And** a retry is attempted once after a 30-second delay

## Epic 5: SaaS Dashboard & Gateway Mode

The user accesses a web dashboard (history, Stripe-style FinOps, visual config). The runner can switch to Gateway Mode (Zero-Secret, Cost-Cap). External systems can trigger tasks via API.

### Story 5.1: SaaS Backend Scaffolding (.NET 10 Hexagonal)

As an administrator,
I want a .NET 10 backend API with hexagonal architecture,
So that the SaaS dashboard has a solid, maintainable foundation that respects clean architecture principles.

**Acceptance Criteria:**

**Given** the developer initializes the backend project
**When** the solution is scaffolded
**Then** the structure contains 4 projects: `Codyft.Domain` (POCO entities, interfaces), `Codyft.Application` (use cases, CQRS), `Codyft.Infrastructure` (EF Core Fluent API, Redis, OpenTelemetry), `Codyft.Api` (controllers, SignalR hubs, OpenAPI 3.1)
**And** domain entities have NO EF annotations (naked POCOs)
**And** all database mapping uses Fluent API via `IEntityTypeConfiguration<T>` in Infrastructure

**Given** the API is running
**When** a client hits the health endpoint
**Then** it returns 200 OK with OpenAPI 3.1 documentation available at `/swagger`
**And** error responses follow RFC 7807 (Problem Details) format
**And** naming conventions are enforced: C# PascalCase, JSON camelCase, PostgreSQL snake_case (via EFCore.NamingConventions)

### Story 5.2: Gateway Mode (Zero-Secret & Cost-Cap)

As a developer,
I want the runner to operate in Gateway Mode where LLM requests transit through the SaaS backend,
So that my local machine never stores API keys and my budget is enforced server-side.

**Acceptance Criteria:**

**Given** the runner is configured with `mode: gateway` in `codyft.config.yml`
**When** the runner authenticates
**Then** it uses OAuth 2.0 Device Authorization Grant: the developer logs in via browser, obtains a Refresh Token, and requests short-lived Access Tokens (5 min TTL)

**Given** the runner sends a prompt to the LLM during task execution
**When** it operates in Gateway Mode
**Then** the request transits via the SaaS .NET API with the JWT access token
**And** the SaaS backend injects the real API key server-side (Zero-Secret)
**And** the response is streamed back to the CLI runner

**Given** a task execution's token cost reaches the configured Cost-Cap limit
**When** the Cost-Cap engine detects the threshold
**Then** the current LLM request is terminated
**And** the task is flagged with status `failed` and reason `cost-cap-exceeded`
**And** the cost event is immutably traced in the PostgreSQL database (NFR5)

### Story 5.3: Task History Dashboard

As a developer,
I want to view the history of all my tasks on a web dashboard,
So that I can track what was executed, when, and what the results were.

**Acceptance Criteria:**

**Given** the user is authenticated on the Next.js dashboard
**When** they navigate to the task history page
**Then** it displays a list of all tasks with: date, status (icon), description, repo, files changed, test results, cost, and PR link
**And** the main summary view renders in < 1.5s (95th percentile — NFR1)

**Given** the user clicks on a specific task
**When** the detail view loads
**Then** it shows: full execution timeline (as a visual agent timeline), git diff summary, test output, token breakdown, and cost in €/$
**And** the UX follows the "Trust Analysis" principle: success or failure is understandable in < 5 seconds

**Given** a runner sends execution results via webhook
**When** the SaaS backend receives the payload
**Then** the acknowledgment is returned in < 500ms (NFR2)
**And** the task data is persisted in PostgreSQL and available on the dashboard

### Story 5.4: FinOps Metrics & Visual Configuration

As a developer,
I want Stripe-style cost visualization and the ability to configure my projects via the web UI,
So that I have full financial visibility and can adjust guardrails without editing YAML files.

**Acceptance Criteria:**

**Given** the user navigates to the FinOps page
**When** the page loads
**Then** it displays: cumulative token consumption (graph over 30 days), cost trends (daily/weekly/monthly in €/$), cost per project breakdown, and cost per task averages
**And** the display follows the "FinOps Clarity" UX principle (Stripe-style, not server log)

**Given** the user navigates to a project's configuration page
**When** they adjust settings via the UI
**Then** dynamic sliders are available for: budget cap (€/$/tokens), execution timeout (minutes), and max files changed threshold
**And** preset selection is available (conservative/balanced/yolo) with a visual explanation of each
**And** protected paths can be added/removed via a list editor
**And** changes are synced back to the runner's config (via webhook or next poll)

### Story 5.5: REST API & Webhook Integration

As a system integrator,
I want external systems to trigger Codyft tasks via REST API and webhooks,
So that project management tools can automate task delegation to the agent.

**Acceptance Criteria:**

**Given** an external system sends a POST request to `/api/tasks` with a valid payload (description, repo, branch, type)
**When** the API receives the request
**Then** the task is created, queued, and a `201 Created` response is returned with the task ID
**And** the API is documented via OpenAPI 3.1
**And** authentication is required (JWT Bearer token)

**Given** an external webhook payload arrives (e.g., from Trello, GitHub Issues, or a project management tool)
**When** the webhook endpoint receives it
**Then** the system extracts task parameters: description, repo, branch, and type from the payload
**And** a `SleepTask` is created and queued
**And** the acknowledgment is returned in < 500ms (NFR2)

**Given** the webhook payload is malformed or missing required fields
**When** the API validates the input
**Then** a `400 Bad Request` response is returned following RFC 7807 format with details of the validation errors

## Epic 6: Advanced Runner (V2)

The user creates tasks in natural language, the system manages a multi-task queue, the Check Gate integrates linters/AI self-review, and interactive actions are available from messaging. Extended support (WhatsApp, GitLab).

### Story 6.1: Natural Language Task Parser (NLP)

As a developer,
I want to send coding tasks in natural language via Telegram,
So that I can delegate work without writing YAML — just describe what I need in my own words.

**Acceptance Criteria:**

**Given** the user sends a message like "Cette nuit : implémente DELG-042 sur Deleggo, puis review la PR #18 de Konformiq, mode strict pour les deux"
**When** the NLP parser processes the message
**Then** it produces 2 `SleepTask` objects with: correct `type` (implement / review-only), correct `repo` mapping, correct `branch_name` or PR reference, and config overrides extracted from the message ("mode strict" → preset conservative)

**Given** the NLP parser cannot determine required fields (repo missing, ambiguous description)
**When** the parsing fails
**Then** it sends a clarification request back to the user via OpenClaw ("Which repo should I use for this task?")
**And** waits for the user's response before creating the task

**Given** the message contains multiple tasks
**When** the parser processes them
**Then** each task is created as a separate `SleepTask` with individual priorities based on order of mention

### Story 6.2: Multi-Task Queue & Prioritization (Full Sleep Queue)

As a developer,
I want the runner to manage a queue of multiple tasks with prioritization,
So that I can delegate a full night's worth of work and the runner executes them in the right order.

**Acceptance Criteria:**

**Given** multiple tasks are queued (from NLP, YAML, or API)
**When** the scheduler processes the queue
**Then** tasks are ordered by: explicit priority (if set), then estimated complexity (small first), then submission order
**And** execution proceeds sequentially (one task at a time)

**Given** a task fails with `on_failure: skip-and-continue`
**When** the scheduler handles the failure
**Then** it logs the failure, skips to the next task in the queue, and continues execution

**Given** the global config sets `limits.stop_before: "06:00"`
**When** the current time reaches the stop_before threshold
**Then** the runner finishes the current task (if running) but does not start any new tasks
**And** remaining queued tasks are marked `skipped` with reason `stop-before-reached`

### Story 6.3: Advanced Check Gate (Linters, Typecheckers, Self-Review)

As a developer,
I want the Check Gate to run linters, typecheckers, and AI self-review beyond just tests,
So that the code quality bar is higher and I get multi-layered validation.

**Acceptance Criteria:**

**Given** the project config includes `required_checks: [tests, lint, typecheck]`
**When** the Check Gate runs after agent execution
**Then** it executes each check in sequence: tests → lint → typecheck
**And** results are captured per check: pass/fail, error count, warning count

**Given** `self_review: true` is configured
**When** the Check Gate reaches the self-review step
**Then** it re-invokes the cc-runner in review mode on the agent's own diff
**And** the self-review produces: issues list, confidence level (high/medium/low), and improvement suggestions
**And** the self-review output is attached as a comment on the PR (if PR was created)

**Given** any check in the `required_checks` list fails
**When** the Check Gate evaluates the overall result
**Then** the task follows the same rollback and failure behavior policy as Epic 3 (Story 3.3)

### Story 6.4: Interactive Messaging Actions (Merge, Diff, Rollback)

As a developer,
I want to trigger actions directly from Telegram by replying to the Morning Report,
So that I can manage PRs and tasks from my phone without opening a browser.

**Acceptance Criteria:**

**Given** the Morning Report lists a successful task with a PR
**When** the user replies "merge 1"
**Then** the runner merges the PR on GitHub via the GitHub API
**And** confirms the merge back to the user via Telegram ("PR #34 merged successfully")

**Given** the Morning Report lists a failed or unwanted task
**When** the user replies "abandonne 2"
**Then** the runner closes the PR (if it exists), deletes the remote branch `codyft/{task-id}`
**And** confirms the cancellation via Telegram

**Given** the user wants to see what changed
**When** the user replies "diff 2"
**Then** the runner retrieves the git diff for the task and sends a formatted summary via Telegram
**And** if the diff is too large for Telegram, sends a truncated version with a link to the full PR

### Story 6.5: Extended Platform Support (WhatsApp, GitLab, Bitbucket)

As a developer,
I want to use Codyft with WhatsApp or Discord for messaging, and GitLab or Bitbucket for git hosting,
So that Codyft works with my existing tools regardless of platform.

**Acceptance Criteria:**

**Given** the user configures OpenClaw with a WhatsApp or Discord channel
**When** the runner receives messages via those channels
**Then** the OpenClaw adapter handles them identically to Telegram (same parsing, same actions, same Morning Report delivery)

**Given** the user's repo is hosted on GitLab
**When** the git-manager creates a branch, pushes, and creates a merge request
**Then** the GitLab API is used instead of the GitHub API
**And** the merge request format matches GitLab conventions (MR instead of PR)

**Given** the user's repo is hosted on Bitbucket
**When** the git-manager creates a branch, pushes, and creates a pull request
**Then** the Bitbucket API is used
**And** the PR format matches Bitbucket conventions

**Given** the git hosting platform is configured in `codyft.config.yml` (field: `git_provider: github | gitlab | bitbucket`)
**When** the git-manager initializes
**Then** it selects the correct API adapter based on the config
