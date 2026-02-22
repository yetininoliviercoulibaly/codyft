# Story 1.1: Initialize OpenClaw Skill Project

Status: done

## Story

As a developer,
I want a fully scaffolded TypeScript CLI project registered as an OpenClaw skill,
So that I have a working foundation to build the Codyft runner upon.

## Acceptance Criteria

1. **Given** the developer runs the TS CLI starter initialization
   **When** the project scaffolding completes
   **Then** the following structure exists: `package.json` (with `openclaw-skill` type, `bin` pointing to `cli.ts`), `tsconfig.json` (strict mode), `SKILL.md` (OpenClaw manifest), `src/index.ts` (OpenClaw entry point), `src/cli.ts` (standalone CLI entry point)
   **And** `npm run build` compiles without errors
   **And** `openclaw skill install codyft` recognizes the skill via SKILL.md
   **And** both entry points (`index.ts` and `cli.ts`) bootstrap the application and exit cleanly when invoked with no arguments

## Tasks / Subtasks

- [x] Task 1: Initialize Node.js project with package.json (AC: #1)
  - [x] 1.1: Run `npm init` or create `package.json` manually with correct fields
  - [x] 1.2: Set `"type": "module"` for ESM support
  - [x] 1.3: Add `"openclaw-skill"` type field in package.json
  - [x] 1.4: Configure `"bin"` field pointing to compiled CLI entry point
  - [x] 1.5: Add project metadata (name: `codyft`, version: `0.1.0`, description, author: Yetinin)
- [x] Task 2: Configure TypeScript with strict mode (AC: #1)
  - [x] 2.1: Install TypeScript as devDependency (`typescript@~5.9.x` — latest stable before TS 6 beta)
  - [x] 2.2: Create `tsconfig.json` with `strict: true`, `target: "ES2024"`, `module: "nodenext"`, `moduleResolution: "nodenext"`, `outDir: "dist"`, `rootDir: "src"`, `sourceMap: true`, `esModuleInterop: true`, `declaration: true`
  - [x] 2.3: Verify compilation with `npx tsc --noEmit`
- [x] Task 3: Install core dependencies (AC: #1)
  - [x] 3.1: Install `commander` (CLI framework) — latest stable (v14.x, requires Node.js >= 20)
  - [x] 3.2: Install `@commander-js/extra-typings` for enhanced TS type inference
  - [x] 3.3: Install dev dependencies: `@types/node`, `tsx` (for dev running), `rimraf` (for clean builds)
  - [x] 3.4: Add npm scripts: `build`, `dev`, `clean`, `start`
- [x] Task 4: Create project directory structure (AC: #1)
  - [x] 4.1: Create `src/` root directory
  - [x] 4.2: Create `src/index.ts` — OpenClaw skill entry point (primary)
  - [x] 4.3: Create `src/cli.ts` — Standalone CLI entry point (secondary)
  - [x] 4.4: Create placeholder directories for future modules:
    - `src/sleep-queue/` (parser.ts, scheduler.ts)
    - `src/engine/` (orchestrator.ts, git-manager.ts, check-gate.ts)
    - `src/engine/agents/` (agent-runner.ts, cc-runner.ts)
    - `src/adapters/` (openclaw-adapter.ts, standalone-adapter.ts, saas-webhook.ts)
    - `src/modes/` (standalone.ts, gateway.ts)
    - `src/reporting/` (morning-report.ts, alert-engine.ts)
    - `src/config/` (loader.ts, presets.ts)
    - `src/logger/` (audit-logger.ts)
  - [x] 4.5: Add `.gitkeep` or minimal placeholder exports in each directory
- [x] Task 5: Create SKILL.md (OpenClaw manifest) (AC: #1)
  - [x] 5.1: Create `SKILL.md` with YAML frontmatter: name, description, version, metadata.openclaw (env vars, required CLI tools)
  - [x] 5.2: Add skill description in markdown body (what Codyft does, how to use)
  - [x] 5.3: Declare required env vars in metadata: `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`
  - [x] 5.4: Declare required CLI tools: `git`, `node`
- [x] Task 6: Implement entry points (AC: #1)
  - [x] 6.1: `src/index.ts` — OpenClaw skill entry point: parse incoming OpenClaw message context, bootstrap app, exit cleanly with no args
  - [x] 6.2: `src/cli.ts` — Standalone CLI entry point: use Commander.js to define `codyft` command with `--version`, `--help`, and a placeholder `run` subcommand; exit cleanly with no args
  - [x] 6.3: Add shebang (`#!/usr/bin/env node`) to cli.ts for direct execution
- [x] Task 7: Configure build and verify (AC: #1)
  - [x] 7.1: `npm run build` compiles without errors
  - [x] 7.2: `node dist/cli.js --version` outputs version
  - [x] 7.3: `node dist/cli.js --help` outputs usage
  - [x] 7.4: `node dist/cli.js` (no args) exits cleanly with help message
  - [x] 7.5: `node dist/index.js` exits cleanly when no OpenClaw context
- [x] Task 8: Create essential project files (AC: #1)
  - [x] 8.1: Create `.gitignore` (node_modules, dist, .codyft, *.log, .env*)
  - [x] 8.2: Create `codyft.config.yml` with default config structure (empty defaults placeholder for Story 1.2)
  - [x] 8.3: Initialize git repository (`git init`)
  - [ ] 8.4: Create initial commit with scaffolding

## Dev Notes

### Critical Architecture Context

This is Story 1.1 — the **first story of the entire Codyft project**. This is a greenfield project with no existing code. The scaffolding must establish patterns that ALL subsequent stories will follow.

**Codyft is an OpenClaw skill** — an autonomous coding orchestration tool. The runner is the core product (Pilier 1). The SaaS dashboard (Pilier 2) is separate and optional.

### Architecture Patterns & Constraints

**Dual Entry Points (CRITICAL):**
- `src/index.ts` = PRIMARY entry point for OpenClaw ecosystem (triggered by Telegram messages via OpenClaw Gateway)
- `src/cli.ts` = SECONDARY entry point for standalone CLI usage (manual invocation)
- Both MUST bootstrap the same application core — only the input source differs
- The Night Engine calls abstract interfaces without knowing which entry point was used

**OpenClaw Skill Structure:**
- `SKILL.md` is the manifest file that OpenClaw reads to register the skill
- SKILL.md uses YAML frontmatter for metadata (name, description, version, env vars, required tools)
- The skill is installed via `openclaw skill install codyft`
- OpenClaw provides: messaging channels (Telegram), secrets system (encrypted env vars), skill distribution (ClawHub)

**Project Structure from Architecture Doc:**
```
codyft-runner/                      # This is what we're creating
├── SKILL.md                        # OpenClaw manifest (ClawHub)
├── package.json                    # "openclaw-skill", bin: cli.ts
├── codyft.config.yml               # Config defaults
└── src/
    ├── index.ts                    # Entry point OpenClaw skill (PRIMARY)
    ├── cli.ts                      # Entry point CLI standalone (SECONDARY)
    ├── sleep-queue/                # Pilier A
    │   ├── parser.ts
    │   └── scheduler.ts
    ├── engine/                     # Pilier B (Night Engine)
    │   ├── orchestrator.ts
    │   ├── git-manager.ts
    │   ├── check-gate.ts
    │   └── agents/
    │       ├── agent-runner.ts     # Abstract interface
    │       └── cc-runner.ts        # Claude Code CLI implementation
    ├── adapters/
    │   ├── openclaw-adapter.ts     # Messaging IN/OUT via OpenClaw
    │   ├── standalone-adapter.ts   # Console/file output (CLI mode)
    │   └── saas-webhook.ts         # Optional SaaS sync
    ├── modes/
    │   ├── standalone.ts           # Local API keys
    │   └── gateway.ts              # SaaS Zero-Secret (stub)
    ├── reporting/
    │   ├── morning-report.ts
    │   └── alert-engine.ts
    ├── config/
    │   ├── loader.ts
    │   └── presets.ts
    └── logger/
        └── audit-logger.ts
```

**IMPORTANT:** The architecture doc uses `src/engine/` but the reference doc uses `src/night-engine/`. Use `src/engine/` as specified in the architecture doc — it's the authoritative source. The agents subdirectory is at `src/engine/agents/`.

### Technical Stack Requirements

**Runtime & Language:**
- **Node.js 24 LTS** (current LTS as of Feb 2026, requires >= 20 for Commander v14)
- **TypeScript ~5.9.x** (latest stable — TS 6.0 is in beta as of Feb 2026, do NOT use beta)
- **Strict mode MANDATORY** (`"strict": true` in tsconfig.json)
- **ESM modules** (`"type": "module"` in package.json, `"module": "nodenext"` in tsconfig)

**Dependencies:**
- `commander` v14.x — CLI framework (node.js command-line interfaces)
- `@commander-js/extra-typings` — enhanced TypeScript type inference for Commander
- `@types/node` — Node.js type definitions
- `tsx` — TypeScript execution for development (replaces ts-node for ESM)
- `rimraf` — cross-platform rm -rf for clean builds

**Naming Conventions (from Architecture Doc):**
- TypeScript/Node.js files: `kebab-case` (e.g., `git-manager.ts`, `cc-runner.ts`)
- TypeScript interfaces/classes: `PascalCase` (e.g., `AgentRunner`, `SleepTask`)
- TypeScript variables/functions: `camelCase`
- Config files: `kebab-case` (e.g., `codyft.config.yml`)

### SKILL.md Format

OpenClaw SKILL.md uses YAML frontmatter + markdown body:

```markdown
---
name: codyft
description: Autonomous coding orchestration — delegate tasks, agents code while you sleep
version: 0.1.0
metadata:
  openclaw:
    env:
      - ANTHROPIC_API_KEY
      - GITHUB_TOKEN
    tools:
      required:
        - git
        - node
---

# Codyft

Your code keeps drifting.

## What it does
Codyft orchestrates AI coding agents (Claude Code) to execute tasks autonomously...

## Usage
[Usage instructions]
```

### What NOT To Do

- **DO NOT** create the SaaS backend (codyft-api) or frontend (codyft-web) — those are separate repos/projects for Epic 5
- **DO NOT** implement any business logic (Sleep Queue, Night Engine, etc.) — just create the directory structure and placeholder files
- **DO NOT** use TypeScript 6.0 beta — stick with 5.9.x stable
- **DO NOT** use CommonJS — use ESM (`"type": "module"`)
- **DO NOT** add any runtime dependencies beyond Commander.js — keep it minimal
- **DO NOT** store any secrets in config files — secrets come from OpenClaw env vars
- **DO NOT** create a `templates/` directory — it's in the reference doc but not in the architecture doc

### package.json Key Fields

```json
{
  "name": "codyft",
  "version": "0.1.0",
  "type": "module",
  "description": "Autonomous coding orchestration — your code keeps drifting",
  "bin": {
    "codyft": "./dist/cli.js"
  },
  "scripts": {
    "build": "rimraf dist && tsc",
    "dev": "tsx src/cli.ts",
    "clean": "rimraf dist",
    "start": "node dist/cli.js"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
```

### tsconfig.json Key Settings

```json
{
  "compilerOptions": {
    "target": "ES2024",
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "strict": true,
    "outDir": "dist",
    "rootDir": "src",
    "sourceMap": true,
    "declaration": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Project Structure Notes

- Alignment with unified project structure: **FULL** — follows the architecture doc's `codyft-runner/` structure exactly
- The project root IS the runner (we're not creating a monorepo — the runner is the core product)
- Detected variance: reference doc uses `src/night-engine/` but architecture doc uses `src/engine/`. **Use `src/engine/`** (architecture doc is authoritative).
- Detected variance: reference doc includes `templates/morning-report.md`. This is V2 scope — do NOT create it now.

### References

- [Source: docs/planning-artifacts/architecture.md#Project Structure & Boundaries] — Complete directory structure
- [Source: docs/planning-artifacts/architecture.md#Starter Template Evaluation] — TS CLI starter selection rationale
- [Source: docs/planning-artifacts/architecture.md#Implementation Patterns & Consistency Rules] — Naming conventions
- [Source: docs/codyft-prd-for-architect.md#Section 7 - Contraintes techniques NON-NÉGOCIABLES] — OpenClaw is central, runner is core product
- [Source: docs/codyft-prd-for-architect.md#Section 8 - Stack technique validée] — Runner stack (TS, Commander.js, child_process)
- [Source: docs/codyft-prd-for-architect.md#Section 9 - Structure du runner] — Runner file structure
- [Source: docs/codyft-reference.md#Section 2.7 - Structure du skill OpenClaw] — SKILL.md manifest, skill directory layout
- [Source: docs/codyft-reference.md#Section 2.8 - Sécurité et gestion des secrets] — Secrets via OpenClaw, never in config
- [Source: docs/planning-artifacts/epics.md#Story 1.1] — Acceptance criteria and story definition

## Dev Agent Record

### Agent Model Used

Claude Opus 4.6

### Debug Log References

- `npm run build` — zero errors, TypeScript 5.9.3
- `node dist/cli.js --version` — outputs `0.1.0`
- `node dist/cli.js --help` — outputs usage with `run` subcommand
- `node dist/cli.js run` — outputs placeholder message
- `node dist/index.js` — exits cleanly: "No OpenClaw context detected"

### Completion Notes List

- Project scaffolded in `runner/` subdirectory (user choice, not at root)
- TypeScript 5.9.3 installed (latest stable, TS 6.0 beta avoided)
- Commander.js v14.0.3 with @commander-js/extra-typings v14.0.0
- ESM modules enabled (`"type": "module"`, `"module": "nodenext"`)
- 19 source files created across 8 module directories
- All placeholder modules have `export {}` with JSDoc describing future implementation story
- SKILL.md with full OpenClaw manifest (YAML frontmatter + markdown body)
- codyft.config.yml with complete default config structure (conservative preset)
- Git repository initialized at project root (`C:\Source\codyft`)
- Task 8.4 (initial commit) left unchecked — awaiting user decision on commit

### Change Log

- 2026-02-20: Story 1.1 implemented — full project scaffolding in `runner/` with TypeScript, Commander.js, OpenClaw SKILL.md, all placeholder modules, and default config
- 2026-02-20: Code review fixes — version imported from package.json (H1), cli.ts uses @commander-js/extra-typings (H2), removed process.exit(0) from index.ts (M1), guarded main() auto-invocation (M2)

### File List

- runner/package.json
- runner/tsconfig.json
- runner/package-lock.json
- runner/SKILL.md
- runner/codyft.config.yml
- runner/.gitignore
- runner/src/index.ts
- runner/src/cli.ts
- runner/src/sleep-queue/parser.ts
- runner/src/sleep-queue/scheduler.ts
- runner/src/engine/orchestrator.ts
- runner/src/engine/git-manager.ts
- runner/src/engine/check-gate.ts
- runner/src/engine/agents/agent-runner.ts
- runner/src/engine/agents/cc-runner.ts
- runner/src/adapters/openclaw-adapter.ts
- runner/src/adapters/standalone-adapter.ts
- runner/src/adapters/saas-webhook.ts
- runner/src/modes/standalone.ts
- runner/src/modes/gateway.ts
- runner/src/reporting/morning-report.ts
- runner/src/reporting/alert-engine.ts
- runner/src/config/loader.ts
- runner/src/config/presets.ts
- runner/src/logger/audit-logger.ts
- .gitignore
