# Story 1.2: Configuration System (3-Level Inheritance)

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want a configuration system that merges settings across 3 levels (Global > Project > Task),
So that I can define default behaviors globally and override them per project or per task.

## Acceptance Criteria

1. **Given** a `codyft.config.yml` file exists with a `defaults` section
   **When** the config loader reads the file
   **Then** it returns a resolved config object with all default values applied

2. **Given** a `projects.deleggo` section exists in the config file
   **When** the config loader resolves config for project "deleggo"
   **Then** project-level values override global defaults (e.g., `autonomy: conservative` overrides `autonomy: balanced`)
   **And** global values not overridden are preserved

3. **Given** a task-level YAML inline override specifies `max_duration_hours: 1`
   **When** the config loader resolves config for that task
   **Then** the task-level value overrides both project and global values
   **And** a `ResolvedTaskConfig` object is returned with the fully merged configuration

4. **Given** the preset `conservative` is selected
   **When** the config loader applies the preset
   **Then** the resolved config includes: `merge: never-auto`, `branch_strategy: feature-branch`, `on_failure: notify-and-wait`
   **And** the preset `conservative` is the only available preset in MVP

## Tasks / Subtasks

- [x] Task 1: Add YAML parsing dependency (AC: #1)
  - [x] 1.1: Install `yaml` package (npm package `yaml` v2.x — the modern, TypeScript-native YAML parser)
  - [x] 1.2: Verify import works with ESM (`import { parse } from 'yaml'`)
  - [x] 1.3: Do NOT use `js-yaml` — it lacks native TypeScript types and ESM support is weaker

- [x] Task 2: Define TypeScript interfaces for the config system (AC: #1, #2, #3, #4)
  - [x] 2.1: Create `src/config/types.ts` with all config interfaces
  - [x] 2.2: Define `GlobalConfig` interface — top-level defaults section shape
  - [x] 2.3: Define `ProjectConfig` interface — per-project override shape (all fields optional via `Partial<>`)
  - [x] 2.4: Define `TaskOverrides` interface — inline task-level overrides (all fields optional)
  - [x] 2.5: Define `ResolvedTaskConfig` interface — fully merged output with all fields required
  - [x] 2.6: Define `CodyftConfigFile` interface — root shape of `codyft.config.yml` (`defaults`, `projects`, `presets`)
  - [x] 2.7: Define `NotificationConfig` interface — nested config for notification settings
  - [x] 2.8: Define `LimitsConfig` interface — nested config for limits (tokens, duration, stop_before)
  - [x] 2.9: Define `PresetName` type as string literal union: `'conservative'` (MVP only, `'balanced'` | `'yolo'` reserved for Phase 1)

- [x] Task 3: Implement config file loader (AC: #1)
  - [x] 3.1: Implement `loadConfigFile(configPath?: string): CodyftConfigFile` in `src/config/loader.ts`
  - [x] 3.2: Default path resolution: look for `codyft.config.yml` in current working directory, then walk up to project root
  - [x] 3.3: Read YAML file using `yaml` package `parse()` function
  - [x] 3.4: Validate required `defaults` section exists; throw clear error if missing
  - [x] 3.5: Return parsed `CodyftConfigFile` object

- [x] Task 4: Implement 3-level merge logic (AC: #1, #2, #3)
  - [x] 4.1: Implement `resolveConfig(projectName: string, taskOverrides?: TaskOverrides): ResolvedTaskConfig` in `src/config/loader.ts`
  - [x] 4.2: Layer 1 — Start with `defaults` section as base config
  - [x] 4.3: Layer 2 — Deep-merge `projects[projectName]` over defaults (if project exists)
  - [x] 4.4: Layer 3 — Deep-merge `taskOverrides` over the result (if provided)
  - [x] 4.5: Implement deep merge utility that handles nested objects (notifications, limits) correctly — NOT a shallow `Object.assign`
  - [x] 4.6: Return fully resolved `ResolvedTaskConfig` with no undefined fields

- [x] Task 5: Implement preset system (AC: #4)
  - [x] 5.1: Implement `getPreset(name: PresetName): Partial<GlobalConfig>` in `src/config/presets.ts`
  - [x] 5.2: Define `conservative` preset: `{ merge: 'never-auto', branch_strategy: 'feature-branch', on_failure: 'notify-and-wait' }`
  - [x] 5.3: Presets are applied as the FIRST layer before defaults — they provide the baseline, defaults can override
  - [x] 5.4: If config specifies `autonomy: conservative`, the preset values are merged UNDER the explicit config (explicit config wins)
  - [x] 5.5: MVP restriction: only `conservative` preset is functional; throw clear error if `balanced` or `yolo` requested with message "Preset '{name}' is not available in MVP — only 'conservative' is supported"

- [x] Task 6: Update codyft.config.yml with full example structure (AC: #1, #2, #3)
  - [x] 6.1: Uncomment and flesh out the `projects:` section with a realistic example project
  - [x] 6.2: Add `protected_paths` and `required_checks` examples in the project section
  - [x] 6.3: Keep secrets warning comment at top

- [x] Task 7: Wire config loader into CLI entry point (AC: #1)
  - [x] 7.1: Update `src/cli.ts` to import and call config loader on `run` subcommand
  - [x] 7.2: Add `--config` CLI option to specify custom config file path
  - [x] 7.3: Add `--project` CLI option to specify which project config to resolve
  - [x] 7.4: Log resolved config to console (for debugging/verification in MVP)

- [x] Task 8: Write unit tests (AC: #1, #2, #3, #4)
  - [x] 8.1: Create `src/config/loader.test.ts` using Node.js built-in test runner (`node:test`)
  - [x] 8.2: Test: loading valid config file returns GlobalConfig with all defaults
  - [x] 8.3: Test: project-level values override global defaults
  - [x] 8.4: Test: task-level values override both project and global
  - [x] 8.5: Test: deep merge handles nested objects (notifications, limits) correctly
  - [x] 8.6: Test: missing config file throws clear error
  - [x] 8.7: Test: missing `defaults` section throws clear error
  - [x] 8.8: Test: `conservative` preset applies correct values
  - [x] 8.9: Test: requesting unsupported preset (`balanced`, `yolo`) throws MVP restriction error
  - [x] 8.10: Test: unrecognized project name falls back to defaults only

## Dev Notes

### Critical Architecture Context

This is Story 1.2 — the **configuration foundation** that ALL subsequent stories depend on. Every story from 1.3 onwards (adapters, modes, execution engine) will call `resolveConfig()` to get their runtime configuration. Getting the types and merge semantics right here is critical.

**The config system is the backbone of Codyft's flexibility** — it enables the same runner to behave differently per project (conservative for production repos, more aggressive for prototypes) and per task (quick overrides without touching the config file).

### Architecture Patterns & Constraints

**3-Level Inheritance Model (CRITICAL):**
```
Preset (conservative) → defaults (Global) → projects.{name} (Project) → task overrides (Task)
         ↑ baseline          ↑ user defaults        ↑ per-project             ↑ per-execution
```
Each level deep-merges over the previous. Explicit values always win over inherited ones.

**Config File Location:**
- Primary: `codyft.config.yml` in the runner's working directory
- The config file is for the RUNNER, not for individual projects
- Secrets are NEVER in this file — they come from OpenClaw env vars

**Config File Structure (from existing `codyft.config.yml`):**
```yaml
defaults:
  autonomy: conservative
  branch_strategy: feature-branch
  on_failure: notify-and-wait
  merge: never-auto
  notifications:
    on_task_complete: false
    on_blocker: true
    on_all_done: true
  limits:
    max_tokens_per_night: 500000
    max_duration_hours: 6
    stop_before: "06:00"

projects:
  deleggo:
    autonomy: conservative
    required_checks: [tests]
    protected_paths:
      - src/core/domain/**
      - .env*
    limits:
      max_duration_hours: 2
```

**Deep Merge Semantics:**
- Nested objects (notifications, limits) are recursively merged, NOT replaced
- Arrays (protected_paths, required_checks) are REPLACED, not concatenated — project array overrides global array entirely
- `undefined`/missing keys are skipped (they don't override existing values)
- `null` explicitly clears a value

**Preset Mechanics (MVP):**
- Only `conservative` preset exists in MVP
- Preset provides baseline values that `defaults` section can override
- The merge chain is: `preset → defaults → project → task`
- If user sets `autonomy: conservative` in config, the loader looks up the preset and applies its values as the starting point

### Technical Stack Requirements

**New Dependency Required:**
- `yaml` v2.x (npm package) — modern YAML parser with native TypeScript support
  - Do NOT use `js-yaml` — it has weaker TypeScript types and ESM compatibility issues
  - `yaml` package provides `parse()` and `stringify()` functions
  - Import: `import { parse } from 'yaml'`

**Existing Stack (from Story 1.1):**
- Node.js >= 20, TypeScript 5.9.3, ESM modules
- Commander.js v14 for CLI
- Node.js built-in test runner (`node:test`) for tests
- Build: `rimraf dist && tsc`

**Naming Conventions (MUST follow):**
- Files: `kebab-case` (e.g., `loader.ts`, `presets.ts`, `types.ts`)
- Interfaces: `PascalCase` (e.g., `ResolvedTaskConfig`, `GlobalConfig`)
- Variables/functions: `camelCase` (e.g., `resolveConfig`, `loadConfigFile`)
- No barrel exports from index files — import directly from module files

### What NOT To Do

- **DO NOT** implement runtime config watching/hot-reload — config is loaded once per execution
- **DO NOT** add JSON Schema validation — simple TypeScript type checking is sufficient for MVP
- **DO NOT** store or read secrets from the config file — secrets come from OpenClaw env vars (Story 1.4)
- **DO NOT** implement `balanced` or `yolo` presets — only `conservative` in MVP, throw error for others
- **DO NOT** create a config GUI or interactive config editor — this is CLI-only
- **DO NOT** use `lodash` or any utility library for deep merge — implement a simple recursive merge function (the shape is known and simple)
- **DO NOT** add validation for unknown config keys — be permissive, only validate required fields

### Previous Story Intelligence (Story 1.1)

**Key learnings from Story 1.1 scaffolding:**
- Project lives in `runner/` subdirectory (NOT at repo root)
- All source files are currently stubs with `export {}` — loader.ts and presets.ts need to be fully replaced
- `codyft.config.yml` already exists at `runner/codyft.config.yml` with default structure — update it, don't recreate
- Commander.js CLI is set up in `src/cli.ts` with a `run` subcommand — add `--config` and `--project` options there
- Test script exists: `"test": "node --test dist/**/*.test.js"` — tests compile with TypeScript and run from `dist/`
- TypeScript config: strict mode, ES2024 target, nodenext module resolution

**File paths to modify:**
- `runner/src/config/loader.ts` — replace stub with full implementation
- `runner/src/config/presets.ts` — replace stub with preset definitions
- `runner/codyft.config.yml` — update with full example structure
- `runner/src/cli.ts` — add config options to CLI

**New files to create:**
- `runner/src/config/types.ts` — TypeScript interfaces
- `runner/src/config/loader.test.ts` — unit tests

### Project Structure Notes

- Alignment with unified project structure: **FULL** — all files go in existing `runner/src/config/` directory
- No new directories needed — `src/config/` was created in Story 1.1
- The config system is internal to the runner — no cross-project dependencies

### References

- [Source: docs/planning-artifacts/epics.md#Story 1.2] — Acceptance criteria and user story definition
- [Source: docs/planning-artifacts/architecture.md#Configuration System (3 Levels)] — 3-level inheritance design (Global > Project > Task)
- [Source: docs/planning-artifacts/architecture.md#MVP Scope (Phase 0) Constraints] — Conservative-only preset in MVP
- [Source: docs/planning-artifacts/architecture.md#Implementation Patterns & Consistency Rules] — Naming conventions
- [Source: docs/planning-artifacts/prd.md#FR-A16] — 3-level config inheritance requirement
- [Source: docs/planning-artifacts/prd.md#FR-A17] — Behavior presets (conservative MVP)
- [Source: docs/planning-artifacts/prd.md#FR-A18] — Per-project settings (paths, budgets, timeouts, merge policy)
- [Source: docs/planning-artifacts/prd.md#FR-A19] — Task-level config override (YAML inline)
- [Source: docs/implementation-artifacts/1-1-initialize-openclaw-skill-project.md] — Previous story patterns and file structure
- [Source: runner/codyft.config.yml] — Existing config file structure to extend

## Dev Agent Record

### Agent Model Used

Claude Opus 4.6

### Debug Log References

- `npm run build` — zero errors, TypeScript 5.9.3
- `node --test dist/config/loader.test.js` — 14 tests, 14 pass, 0 fail
- `node dist/cli.js run --config codyft.config.yml` — outputs resolved defaults correctly
- `node dist/cli.js run --config codyft.config.yml --project deleggo` — project overrides applied correctly (max_duration_hours: 2, required_checks: [tests], protected_paths set)

### Completion Notes List

- `yaml` v2.8.2 installed as runtime dependency (not js-yaml)
- 9 TypeScript interfaces/types defined in `types.ts`: PresetName, NotificationConfig, LimitsConfig, GlobalConfig, ProjectConfig, TaskOverrides, ResolvedTaskConfig, CodyftConfigFile
- Config loader with upward directory walk for file discovery
- Custom `deepMerge` utility: recursive nested object merge, array replacement (not concat), null clears, undefined skips
- Preset system: conservative fully defined, balanced/yolo throw MVP restriction error
- CLI wired with `--config` and `--project` options on `run` subcommand
- 14 unit tests covering all 10 story test scenarios + 4 edge cases
- codyft.config.yml updated with active `projects.deleggo` section

### Change Log

- 2026-02-20: Story 1.2 implemented — configuration system with 3-level inheritance (Preset → Global → Project → Task), deep merge, preset system, CLI integration, and 12 unit tests
- 2026-02-20: Code review fixes — H1: getPreset() deep copy for nested objects (+ regression test), M1: findConfigFile uses accessSync instead of readFileSync, L1: added missing GlobalConfig import in loader.ts, L2: added null-clears-value test for deepMerge

### File List

- runner/src/config/types.ts (new)
- runner/src/config/loader.ts (replaced stub)
- runner/src/config/presets.ts (replaced stub)
- runner/src/config/loader.test.ts (new)
- runner/src/cli.ts (modified — added config imports and --config/--project options)
- runner/codyft.config.yml (modified — added projects.deleggo section)
- runner/package.json (modified — added yaml dependency)
- runner/package-lock.json (modified — updated lockfile)
