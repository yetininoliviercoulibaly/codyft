# Story 1.3: Agnostic Abstractions (AgentRunner, Adapters, Modes)

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want abstract interfaces for agent execution, messaging adapters, and execution modes,
So that the Night Engine core is decoupled from specific implementations and supports future agents, channels, and modes.

## Acceptance Criteria

1. **Given** the `AgentRunner` interface is defined in `src/engine/agents/agent-runner.ts`
   **When** a developer implements a new agent
   **Then** they implement `execute(task: SleepTask, config: AgentConfig): Promise<AgentResult>`, `review(paths: string[], config: ReviewConfig): Promise<ReviewResult>`, and `abort(): Promise<void>`
   **And** the cc-runner (`src/engine/agents/cc-runner.ts`) is the default implementation (stub for now, full implementation in Epic 2)

2. **Given** the adapter interfaces are defined in `src/adapters/`
   **When** the runner is invoked via OpenClaw
   **Then** `openclaw-adapter.ts` handles messaging IN/OUT
   **And** when invoked via CLI, `standalone-adapter.ts` handles console/file output

3. **Given** the mode interfaces are defined in `src/modes/`
   **When** the runner operates in Standalone mode
   **Then** `standalone.ts` provides direct LLM API calls using local keys
   **And** `gateway.ts` exists as a stub (full implementation in Epic 5)
   **And** the Night Engine calls the mode interface without knowing which mode is active

## Tasks / Subtasks

- [x] Task 1: Define shared domain types (AC: #1, #2, #3)
  - [x] 1.1: Create `src/types.ts` (project-wide shared types) with: `SleepTask` interface (id, type, description, repo, branch_name, status, config overrides), `TaskStatus` type (`'queued' | 'running' | 'success' | 'partial' | 'failed' | 'skipped'`), `TaskType` type (`'implement' | 'review-only'`)
  - [x] 1.2: Define `AgentResult` interface: `{ success: boolean; output: string; filesChanged: string[]; tokenCount: number; costEstimate: number; error?: string }`
  - [x] 1.3: Define `ReviewResult` interface: `{ issues: ReviewIssue[]; confidenceLevel: 'high' | 'medium' | 'low'; suggestions: string[] }`
  - [x] 1.4: Define `ReviewIssue` interface: `{ severity: 'critical' | 'warning' | 'info'; file: string; line?: number; description: string }`
  - [x] 1.5: These types are consumed by ALL modules (agents, adapters, modes, orchestrator) — place in `src/types.ts` as the single source of truth

- [x] Task 2: Define AgentRunner abstract interface (AC: #1)
  - [x] 2.1: Replace stub in `src/engine/agents/agent-runner.ts` with abstract interface
  - [x] 2.2: Define `AgentConfig` interface: `{ model: string; maxTurns: number; timeout: number; workingDirectory: string }`
  - [x] 2.3: Define `ReviewConfig` interface: `{ model: string; maxTurns: number; targetPaths: string[] }`
  - [x] 2.4: Define `AgentRunner` interface with three methods:
    - `execute(task: SleepTask, config: AgentConfig): Promise<AgentResult>`
    - `review(paths: string[], config: ReviewConfig): Promise<ReviewResult>`
    - `abort(): Promise<void>`
  - [x] 2.5: Export all interfaces from the file

- [x] Task 3: Implement cc-runner stub (AC: #1)
  - [x] 3.1: Replace stub in `src/engine/agents/cc-runner.ts` with a class `CcRunner` that implements `AgentRunner`
  - [x] 3.2: `execute()`: return a placeholder `AgentResult` with `success: false` and `output: 'cc-runner not yet implemented — see Story 2.3'`
  - [x] 3.3: `review()`: return a placeholder `ReviewResult` with empty issues
  - [x] 3.4: `abort()`: resolve immediately with a console.log placeholder
  - [x] 3.5: The class MUST compile and satisfy the interface — it is a typed stub, not an empty `export {}`

- [x] Task 4: Define MessagingAdapter interface (AC: #2)
  - [x] 4.1: Create `src/adapters/messaging-adapter.ts` with abstract interface
  - [x] 4.2: Define `IncomingMessage` interface: `{ raw: string; source: string; timestamp: Date; metadata?: Record<string, unknown> }`
  - [x] 4.3: Define `OutgoingMessage` interface: `{ content: string; recipient?: string; format?: 'text' | 'markdown' }`
  - [x] 4.4: Define `MessagingAdapter` interface with methods:
    - `receiveMessage(): Promise<IncomingMessage | null>` (poll or return queued message)
    - `sendMessage(message: OutgoingMessage): Promise<void>`
    - `acknowledge(messageId: string): Promise<void>`
  - [x] 4.5: Export all interfaces

- [x] Task 5: Implement OpenClaw adapter stub (AC: #2)
  - [x] 5.1: Replace stub in `src/adapters/openclaw-adapter.ts` with class `OpenClawAdapter` implementing `MessagingAdapter`
  - [x] 5.2: All methods return placeholder results with `'openclaw-adapter not yet implemented — see Story 1.4'`
  - [x] 5.3: The class MUST compile and satisfy the interface

- [x] Task 6: Implement Standalone adapter (AC: #2)
  - [x] 6.1: Replace stub in `src/adapters/standalone-adapter.ts` with class `StandaloneAdapter` implementing `MessagingAdapter`
  - [x] 6.2: `sendMessage()`: write to console (`console.log`) — this is the REAL standalone implementation, not a stub
  - [x] 6.3: `receiveMessage()`: return `null` (standalone mode doesn't receive external messages — tasks come from CLI/YAML)
  - [x] 6.4: `acknowledge()`: no-op (no external messaging system to acknowledge to)

- [x] Task 7: Define ExecutionMode interface (AC: #3)
  - [x] 7.1: Create `src/modes/execution-mode.ts` with abstract interface
  - [x] 7.2: Define `LlmRequest` interface: `{ prompt: string; model: string; maxTokens: number; temperature?: number }`
  - [x] 7.3: Define `LlmResponse` interface: `{ content: string; tokensUsed: number; costEstimate: number; model: string }`
  - [x] 7.4: Define `ExecutionMode` interface with methods:
    - `sendPrompt(request: LlmRequest): Promise<LlmResponse>`
    - `isAvailable(): Promise<boolean>` (check if mode is usable — keys present, gateway reachable, etc.)
    - `getName(): string` (return `'standalone'` or `'gateway'`)
  - [x] 7.5: Export all interfaces

- [x] Task 8: Implement Standalone mode (AC: #3)
  - [x] 8.1: Replace stub in `src/modes/standalone.ts` with class `StandaloneMode` implementing `ExecutionMode`
  - [x] 8.2: `sendPrompt()`: return placeholder `LlmResponse` — full implementation in Epic 2 when cc-runner calls it. Log: `'standalone mode prompt relay not yet implemented — cc-runner uses subprocess directly'`
  - [x] 8.3: `isAvailable()`: check if `ANTHROPIC_API_KEY` env var exists (return `true`/`false`)
  - [x] 8.4: `getName()`: return `'standalone'`
  - [x] 8.5: Note: In MVP, cc-runner invokes Claude Code CLI as a subprocess directly (not via this mode's `sendPrompt`). The mode interface exists for future agent implementations that call LLM APIs directly.

- [x] Task 9: Implement Gateway mode stub (AC: #3)
  - [x] 9.1: Replace stub in `src/modes/gateway.ts` with class `GatewayMode` implementing `ExecutionMode`
  - [x] 9.2: `sendPrompt()`: throw error `'Gateway mode not yet implemented — see Epic 5 (Story 5.2)'`
  - [x] 9.3: `isAvailable()`: return `false` always (not available in MVP)
  - [x] 9.4: `getName()`: return `'gateway'`

- [x] Task 10: Write unit tests for interfaces and implementations (AC: #1, #2, #3)
  - [x] 10.1: Create `src/engine/agents/agent-runner.test.ts` — verify CcRunner implements AgentRunner, call all 3 methods and check return types
  - [x] 10.2: Create `src/adapters/messaging-adapter.test.ts` — verify both adapters implement MessagingAdapter
  - [x] 10.3: Test StandaloneAdapter.sendMessage writes to stdout
  - [x] 10.4: Create `src/modes/execution-mode.test.ts` — verify both modes implement ExecutionMode
  - [x] 10.5: Test StandaloneMode.isAvailable returns boolean based on env var
  - [x] 10.6: Test GatewayMode.isAvailable returns false
  - [x] 10.7: Test GatewayMode.sendPrompt throws error
  - [x] 10.8: All tests use Node.js built-in test runner (`node:test` + `node:assert`)

## Dev Notes

### Critical Architecture Context

This is Story 1.3 — the **abstraction layer** that makes the Night Engine agent-agnostic, adapter-agnostic, and mode-agnostic. These interfaces are the architectural backbone that ALL Epic 2-6 stories will code against. Getting the interface contracts right here is critical — changing them later requires refactoring all implementations.

**The hexagonal architecture principle is applied to the Runner itself:**
- The Night Engine (core business logic) depends ONLY on abstract interfaces
- Concrete implementations (CcRunner, OpenClawAdapter, StandaloneMode) are injected
- The orchestrator never imports concrete classes directly — it receives interfaces

**Relationship to Story 1.2 (Config System):**
- The config system (Story 1.2) provides `ResolvedTaskConfig` which contains `autonomy`, `on_failure`, `merge`, etc.
- Story 1.3 interfaces consume these config values but don't own them
- `AgentConfig` is a SUBSET of `ResolvedTaskConfig` — only the fields relevant to agent execution
- Import config types from `src/config/types.ts` where needed

### Architecture Patterns & Constraints

**Three Interface Families (CRITICAL):**

```
1. AgentRunner (src/engine/agents/)
   ├── agent-runner.ts    → Interface: execute(), review(), abort()
   └── cc-runner.ts       → Default impl (Claude Code CLI) — stub now, Epic 2

2. MessagingAdapter (src/adapters/)
   ├── messaging-adapter.ts    → Interface: receiveMessage(), sendMessage(), acknowledge()
   ├── openclaw-adapter.ts     → OpenClaw impl — stub now, Story 1.4
   └── standalone-adapter.ts   → Console impl — REAL implementation

3. ExecutionMode (src/modes/)
   ├── execution-mode.ts  → Interface: sendPrompt(), isAvailable(), getName()
   ├── standalone.ts      → Local API keys — partial impl
   └── gateway.ts         → SaaS Zero-Secret — stub, Epic 5
```

**Interface Design Principles:**
- Every interface returns `Promise<T>` — all operations are async even if current impl is sync
- Interfaces are pure TypeScript `interface` declarations, NOT abstract classes
- No runtime dependencies in interface files — only type imports
- Each interface file exports the interface + its associated request/response types

**Dependency Flow (hexagonal):**
```
Entry Points (index.ts, cli.ts)
  → Orchestrator (engine/orchestrator.ts)
    → AgentRunner (interface — doesn't know it's CcRunner)
    → MessagingAdapter (interface — doesn't know it's OpenClaw or Standalone)
    → ExecutionMode (interface — doesn't know it's Standalone or Gateway)
```

**cc-runner specifics (for stub):**
- The cc-runner wraps `claude` CLI as a child process (Story 2.3)
- In MVP, cc-runner does NOT use `ExecutionMode.sendPrompt()` — it spawns Claude Code CLI directly
- The `ExecutionMode` interface exists for future agents that call LLM APIs programmatically
- The stub MUST be a real class with real method signatures — not `export {}`

### Technical Stack Requirements

**No new dependencies for this story** — all interfaces are pure TypeScript.

**Existing Stack (from Stories 1.1 + 1.2):**
- Node.js >= 20, TypeScript 5.9.3, ESM modules, strict mode
- Commander.js v14 for CLI
- `yaml` v2.x for YAML parsing (from Story 1.2)
- Node.js built-in test runner (`node:test` + `node:assert`)
- Build: `rimraf dist && tsc`

**Naming Conventions (MUST follow):**
- Files: `kebab-case` (e.g., `agent-runner.ts`, `messaging-adapter.ts`, `execution-mode.ts`)
- Interfaces: `PascalCase` (e.g., `AgentRunner`, `MessagingAdapter`, `ExecutionMode`)
- Classes: `PascalCase` (e.g., `CcRunner`, `StandaloneAdapter`, `GatewayMode`)
- Variables/functions: `camelCase`
- Type aliases: `PascalCase` (e.g., `TaskStatus`, `TaskType`)

**Import patterns:**
- Use `.js` extension in imports for ESM compatibility: `import { AgentRunner } from './agent-runner.js'`
- Import shared types from `../types.js` (relative path from each module directory)
- Import config types from `../config/types.js` if needed

### What NOT To Do

- **DO NOT** implement business logic in the interfaces — they define contracts only
- **DO NOT** implement the full cc-runner — that's Story 2.3. Only create a typed stub class
- **DO NOT** implement the full OpenClaw adapter — that's Story 1.4. Only create a typed stub class
- **DO NOT** implement the full Gateway mode — that's Story 5.2. Only create a typed stub class
- **DO NOT** use abstract classes — use TypeScript `interface` declarations. Classes implement interfaces via `implements`
- **DO NOT** add dependency injection framework (InversifyJS, tsyringe, etc.) — manual constructor injection is sufficient for MVP
- **DO NOT** create a factory pattern or registry — the orchestrator will receive interfaces via constructor args (set up in entry points)
- **DO NOT** import from `@commander-js/extra-typings` in interface files — interfaces must be framework-free
- **DO NOT** add logging or error handling in stubs — just return placeholder values or throw "not implemented"
- **DO NOT** create barrel exports (index.ts) in each directory — import directly from module files

### Previous Story Intelligence

**From Story 1.1:**
- All target files exist as stubs with `export {}` — replace them entirely
- Project is in `runner/` subdirectory
- Build: `npm run build` → `rimraf dist && tsc`
- Test: `npm test` → `node --test dist/**/*.test.js`
- 19 source files across 8 directories — our story touches 7 files + creates 4 new files

**From Story 1.2:**
- Config types defined in `src/config/types.ts`: `ResolvedTaskConfig`, `GlobalConfig`, `ProjectConfig`, `TaskOverrides`, `LimitsConfig`, `NotificationConfig`, `PresetName`
- Config loader at `src/config/loader.ts`: `loadConfigFile()`, `resolveConfig()`
- The `ResolvedTaskConfig` will be available — Story 1.3 interfaces may reference its fields for agent/adapter/mode configuration
- `yaml` v2.x added as dependency (available if needed)

**Key patterns established:**
- ESM imports with `.js` extension
- No barrel exports
- `node:test` for testing
- All files have JSDoc header comments
- `PascalCase` interfaces, `camelCase` functions

### Project Structure Notes

- Alignment with unified project structure: **FULL** — all files match architecture doc exactly
- No new directories needed — all directories exist from Story 1.1 scaffolding
- **New files to create:** `src/types.ts`, `src/adapters/messaging-adapter.ts`, `src/modes/execution-mode.ts`, test files
- **Files to replace (stubs → implementations):** `agent-runner.ts`, `cc-runner.ts`, `openclaw-adapter.ts`, `standalone-adapter.ts`, `standalone.ts`, `gateway.ts`

### References

- [Source: docs/planning-artifacts/epics.md#Story 1.3] — Acceptance criteria and user story definition
- [Source: docs/planning-artifacts/architecture.md#Local Runner Internal Architecture] — Night Engine architecture with AgentRunner, adapters, modes
- [Source: docs/planning-artifacts/architecture.md#Architectural Boundaries & Integration Points] — Hexagonal architecture within the runner
- [Source: docs/planning-artifacts/architecture.md#Project Structure & Boundaries] — File locations for all interfaces
- [Source: docs/planning-artifacts/architecture.md#Core Architectural Decisions] — Dual-Mode architecture (Standalone vs Gateway)
- [Source: docs/planning-artifacts/epics.md#FR-A5] — Agnostic abstractions requirement
- [Source: docs/planning-artifacts/epics.md#FR-A6] — Abstract AgentRunner interface, cc-runner as default
- [Source: docs/planning-artifacts/epics.md#FR-A4] — Standalone Mode by default
- [Source: docs/implementation-artifacts/1-1-initialize-openclaw-skill-project.md] — File structure and patterns established
- [Source: docs/implementation-artifacts/1-2-configuration-system-3-level-inheritance.md] — Config types that interfaces consume

## Dev Agent Record

### Agent Model Used

Claude Opus 4.6

### Debug Log References

- `npm run build` — zero errors, TypeScript 5.9.3 strict mode
- `npm test` — 35 tests, 35 pass, 0 fail (253ms) — includes 14 Story 1.2 regression + 21 new Story 1.3 tests

### Completion Notes List

- 6 domain types defined in `src/types.ts`: `TaskStatus`, `TaskType`, `SleepTask`, `AgentResult`, `ReviewResult`, `ReviewIssue`
- 3 interface families implemented: AgentRunner (2 types + interface), MessagingAdapter (2 types + interface), ExecutionMode (2 types + interface)
- `CcRunner` class: typed stub implementing `AgentRunner` — returns placeholder results, full impl in Story 2.3
- `OpenClawAdapter` class: typed stub implementing `MessagingAdapter` — full impl in Story 1.4
- `StandaloneAdapter` class: REAL implementation — `sendMessage()` writes to `console.log`
- `StandaloneMode` class: partial implementation — `isAvailable()` checks `ANTHROPIC_API_KEY` env var, `sendPrompt()` is placeholder (cc-runner uses subprocess directly)
- `GatewayMode` class: typed stub — `isAvailable()` returns false, `sendPrompt()` throws (Epic 5)
- All interfaces use `Promise<T>` return types for async compatibility
- All interfaces are pure TypeScript `interface` declarations, not abstract classes
- No new dependencies — all pure TypeScript
- 21 unit tests across 3 test files covering all implementations and interface contracts

### Change Log

- 2026-02-20: Story 1.3 implemented — 3 interface families (AgentRunner, MessagingAdapter, ExecutionMode) with 6 implementations, 6 shared domain types, and 20 unit tests
- 2026-02-20: Code review fixes — H1: StandaloneAdapter.sendMessage() handles format field with [md] prefix, M1: added id field to IncomingMessage + JSDoc for Date serialization, M2: removed console.log side effects from stubs (sendPrompt, abort), M3: added markdown format test for sendMessage

### File List

- runner/src/types.ts (new)
- runner/src/engine/agents/agent-runner.ts (replaced stub)
- runner/src/engine/agents/cc-runner.ts (replaced stub)
- runner/src/engine/agents/agent-runner.test.ts (new)
- runner/src/adapters/messaging-adapter.ts (new)
- runner/src/adapters/openclaw-adapter.ts (replaced stub)
- runner/src/adapters/standalone-adapter.ts (replaced stub)
- runner/src/adapters/messaging-adapter.test.ts (new)
- runner/src/modes/execution-mode.ts (new)
- runner/src/modes/standalone.ts (replaced stub)
- runner/src/modes/gateway.ts (replaced stub)
- runner/src/modes/execution-mode.test.ts (new)
