# Story 1.5: Docker Self-Install Script

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want a single-command Docker installation that sets up OpenClaw + Codyft + config,
So that I can get the full stack running on my VPS without manual setup.

## Acceptance Criteria

1. **Given** the developer runs `docker compose up -d` from the `docker/` directory
   **When** the Docker Compose stack starts
   **Then** it provisions: OpenClaw Gateway, Codyft runner skill, Redis (for state/pubsub), and default `codyft.config.yml`
   **And** images are multi-arch (amd64 + arm64)

2. **Given** the stack is running for the first time
   **When** the health check runs
   **Then** it verifies: OpenClaw is reachable, Codyft skill is registered, Telegram bot is configured (via interactive guide or env var), and Git/Node.js prerequisites are met
   **And** a test task is available to run for end-to-end validation

3. **Given** the developer doesn't have a VPS and runs locally
   **When** they use the same Docker Compose file
   **Then** the stack runs identically on their local machine for testing before VPS deployment

## Tasks / Subtasks

- [x] Task 1: Create docker/ directory structure (AC: #1, #3)
  - [x] 1.1: Create `docker/` directory at project root (`C:\Source\codyft\docker/`)
  - [x] 1.2: Create `docker/docker-compose.yml` — main Compose file (Compose Specification format, NO `version:` field)
  - [x] 1.3: Create `docker/.env.example` — template env file with placeholder values for all required environment variables
  - [x] 1.4: Create `docker/README.md` — quick-start guide for the Docker stack

- [x] Task 2: Create Codyft runner Dockerfile (AC: #1)
  - [x] 2.1: Create `docker/codyft/Dockerfile` for the Codyft runner service
  - [x] 2.2: Use multi-stage build pattern for multi-arch support:
    - Stage 1 (`deps`): `FROM --platform=$BUILDPLATFORM node:24-bookworm-slim` — install dependencies with `npm ci --omit=dev`
    - Stage 2 (`build`): `FROM --platform=$BUILDPLATFORM node:24-bookworm-slim` — compile TypeScript (`npm run build`)
    - Stage 3 (`runtime`): `FROM node:24-bookworm-slim` — copy `dist/` and `node_modules/` from previous stages, run as non-root `node` user
  - [x] 2.3: Install `git` in the runtime stage (required for git-manager operations in Epic 2)
  - [x] 2.4: Copy `runner/` source into the image (package.json, package-lock.json, src/, tsconfig.json, codyft.config.yml, SKILL.md)
  - [x] 2.5: Set `WORKDIR /app` and `CMD ["node", "dist/index.js"]` (OpenClaw skill entry point)
  - [x] 2.6: Add `LABEL` metadata: maintainer, version, description
  - [x] 2.7: Add `.dockerignore` in `docker/codyft/` to exclude `node_modules/`, `dist/`, `.git/`, `*.test.ts`

- [x] Task 3: Write docker-compose.yml with all services (AC: #1, #3)
  - [x] 3.1: Define `openclaw` service — uses official `coollabsio/openclaw:latest` image
    - Expose port 8080 (OpenClaw Gateway web UI/API)
    - Volume mount for OpenClaw config/data persistence
    - Healthcheck: HTTP check on gateway health endpoint
    - Environment variables: `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `TELEGRAM_BOT_TOKEN` (from .env file)
    - Network: `codyft-internal`
    - `restart: unless-stopped`
  - [x] 3.2: Define `codyft` service — builds from `docker/codyft/Dockerfile` with context `../runner`
    - `depends_on: openclaw: condition: service_healthy`
    - Environment variables injected from `.env`: `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `OPENCLAW_CONTEXT` (dynamic), `CODYFT_SECRET_*`
    - Volume mount: `./config:/app/config:ro` for external codyft.config.yml
    - Network: `codyft-internal`
    - `restart: unless-stopped`
  - [x] 3.3: Define `redis` service — uses `redis:7-alpine` image
    - Named volume: `redis_data:/data` for persistence
    - Healthcheck: `["CMD", "redis-cli", "ping"]` with interval 5s, timeout 3s, retries 5
    - Network: `codyft-internal`
    - NOT exposed externally (internal only)
    - `restart: unless-stopped`
  - [x] 3.4: Define named network `codyft-internal` (bridge driver)
  - [x] 3.5: Define named volume `redis_data`

- [x] Task 4: Create .env.example and config templates (AC: #1, #3)
  - [x] 4.1: Create `docker/.env.example` with:
    - `ANTHROPIC_API_KEY=sk-ant-...` (placeholder)
    - `GITHUB_TOKEN=ghp_...` (placeholder)
    - `TELEGRAM_BOT_TOKEN=` (optional — for Telegram integration)
    - `OPENCLAW_VERSION=latest` (pinnable)
    - `CODYFT_VERSION=latest` (pinnable)
  - [x] 4.2: Create `docker/config/codyft.config.yml` — copy of `runner/codyft.config.yml` defaults
  - [x] 4.3: Add `.env` to `docker/.gitignore` to prevent secret leakage

- [x] Task 5: Create health check script (AC: #2)
  - [x] 5.1: Create `docker/scripts/healthcheck.sh` — bash script that verifies the full stack
  - [x] 5.2: Check 1: Verify OpenClaw gateway is reachable (`curl -sf http://openclaw:8080/health`)
  - [x] 5.3: Check 2: Verify Redis is responding (`redis-cli -h redis ping`)
  - [x] 5.4: Check 3: Verify Codyft runner process is alive (check node process)
  - [x] 5.5: Check 4: Verify required env vars are set (`ANTHROPIC_API_KEY`, `GITHUB_TOKEN`)
  - [x] 5.6: Check 5: Verify `git` and `node` are available in the Codyft container
  - [x] 5.7: Output a structured summary: service name, status (OK/FAIL), details
  - [x] 5.8: Exit 0 if all checks pass, exit 1 if any critical check fails

- [x] Task 6: Create install.sh convenience script (AC: #1, #2, #3)
  - [x] 6.1: Create `docker/install.sh` — one-command setup script
  - [x] 6.2: Check prerequisites: `docker` and `docker compose` installed, Docker daemon running
  - [x] 6.3: If `.env` doesn't exist, copy `.env.example` to `.env` and prompt user to fill in API keys
  - [x] 6.4: Run `docker compose up -d` to start the stack
  - [x] 6.5: Wait for services to be healthy (poll with timeout)
  - [x] 6.6: Run `healthcheck.sh` and display results
  - [x] 6.7: Display success message with next steps (Telegram bot setup, test task)
  - [x] 6.8: Make script idempotent — safe to run multiple times (checks if services are already running)

- [x] Task 7: Create test task for end-to-end validation (AC: #2)
  - [x] 7.1: Create `docker/test/test-task.yml` — a minimal YAML task for validation
  - [x] 7.2: Task type: `review-only` (safest, no code modifications)
  - [x] 7.3: Target a public demo repo or provide instructions for user to specify their own
  - [x] 7.4: Include comments explaining this is for first-run validation only

- [x] Task 8: Write docker/README.md documentation (AC: #1, #2, #3)
  - [x] 8.1: Quick Start section: 3-step setup (clone, configure, docker compose up)
  - [x] 8.2: Prerequisites section: Docker, Docker Compose v2+, API keys
  - [x] 8.3: Configuration section: .env variables, codyft.config.yml customization
  - [x] 8.4: Architecture section: service diagram (OpenClaw ↔ Codyft ↔ Redis)
  - [x] 8.5: Troubleshooting section: common issues (port conflicts, missing keys, health check failures)
  - [x] 8.6: Multi-arch build section: instructions for building images with `docker buildx`
  - [x] 8.7: VPS deployment section: tips for running on a remote server

## Dev Notes

### Critical Architecture Context

This is Story 1.5 — the **last story of Epic 1** (Project Scaffolding & Runner Foundation). It provides the Docker self-install infrastructure that lets a developer bootstrap the full Codyft + OpenClaw stack with a single command. This is the "Distribution" story — it packages everything from Stories 1.1-1.4 into a deployable stack.

**This story is infrastructure-focused, NOT code-logic-focused.** It produces Docker configuration files, shell scripts, and documentation — no TypeScript business logic.

**Key insight from research:** OpenClaw skills run INSIDE the OpenClaw gateway container, not as separate Docker services. However, for Codyft's architecture, we deploy the runner as a **separate service** because:
1. The runner needs its own lifecycle (long-running task execution, independent scaling)
2. The runner needs `git` and a working directory for isolated clones (`/tmp/codyft/{task-id}/`)
3. The runner communicates with OpenClaw via env vars and stdout (not internal API calls)

### Architecture Patterns & Constraints

**Docker Stack Architecture:**
```
┌────────────────────────────────────────────┐
│              docker compose up              │
├────────────────────────────────────────────┤
│                                            │
│  ┌──────────────┐  ┌──────────────┐       │
│  │   OpenClaw   │  │   Codyft     │       │
│  │   Gateway    │←→│   Runner     │       │
│  │   (port 8080)│  │   (Node.js)  │       │
│  └──────┬───────┘  └──────┬───────┘       │
│         │                  │               │
│         └──────┬───────────┘               │
│                ▼                           │
│        ┌──────────────┐                    │
│        │    Redis      │                    │
│        │   (internal)  │                    │
│        └──────────────┘                    │
│                                            │
│  Network: codyft-internal (bridge)         │
│  Volume:  redis_data                       │
├────────────────────────────────────────────┤
│  External:                                 │
│  - Telegram Bot API (via OpenClaw)         │
│  - GitHub API (via Codyft runner)          │
│  - Anthropic API (via Codyft runner)       │
└────────────────────────────────────────────┘
```

**Compose Specification (Modern Format):**
- NO `version:` field — Compose Specification (post-v2) does not use version numbers
- Use `depends_on` with `condition: service_healthy` for startup ordering
- Use named networks for service isolation
- Use named volumes for data persistence
- Use `.env` file for secrets (NEVER hardcoded in compose file)

**Multi-Arch Image Strategy:**
- Base image: `node:24-bookworm-slim` (Node.js 24 LTS, Debian Bookworm, minimal)
- Multi-stage Dockerfile: `--platform=$BUILDPLATFORM` on build stages for fast cross-compilation
- Target platforms: `linux/amd64` + `linux/arm64`
- `git` installed in runtime stage (required for Epic 2 git operations)
- Run as non-root `node` user in production

**Dockerfile Multi-Stage Pattern:**
```dockerfile
# Stage 1: Dependencies (on builder platform for speed)
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# Stage 2: Build TypeScript (on builder platform)
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 3: Runtime (target platform)
FROM node:24-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends git && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json SKILL.md codyft.config.yml ./
USER node
CMD ["node", "dist/index.js"]
```

**Healthcheck Patterns:**
- Redis: `redis-cli ping` (standard, tool available in image)
- OpenClaw: HTTP GET on health endpoint
- Codyft runner: Node.js inline health check OR process-alive check (the runner is not an HTTP server, so a process check is more appropriate)

**Environment Variable Flow:**
```
.env file → docker-compose.yml → Container env → process.env → SecretsManager/maskSecrets()
```
- `.env` holds the real secrets
- `docker-compose.yml` maps them to containers using `${VARIABLE}` syntax
- The Codyft container receives them as `process.env` — same as OpenClaw injection
- `SecretsManager` (Story 1.4) reads them, `maskSecrets()` protects log output

### Technical Stack Requirements

**No new runtime dependencies** — this story produces Docker configuration files, shell scripts, and documentation only.

**Docker Stack:**
- Docker Engine 24+ (with Compose v2+ built-in)
- `docker compose` (v2 CLI plugin, NOT legacy `docker-compose` Python binary)
- `docker buildx` for multi-arch builds
- Base images: `node:24-bookworm-slim`, `redis:7-alpine`, `coollabsio/openclaw:latest`

**Existing Stack (from Stories 1.1-1.4):**
- Node.js >= 20 (24 LTS in Docker), TypeScript 5.9.3, ESM modules
- Commander.js v14, yaml v2.8.2
- Build: `rimraf dist && tsc`
- Test: `node --test dist/**/*.test.js`
- runner/ subdirectory contains all TypeScript source

**Naming Conventions:**
- Docker files: `Dockerfile`, `docker-compose.yml`, `.dockerignore`
- Shell scripts: `kebab-case.sh` (e.g., `healthcheck.sh`, `install.sh`)
- Config directories: `lowercase` (e.g., `docker/`, `config/`, `scripts/`)

### What NOT To Do

- **DO NOT** create a custom OpenClaw image — use the official `coollabsio/openclaw:latest` image
- **DO NOT** bundle secrets in the Docker image — use .env file and runtime injection
- **DO NOT** expose Redis externally — it MUST be internal-only on the bridge network
- **DO NOT** use the legacy `version: "3.x"` Compose format — use Compose Specification (no version field)
- **DO NOT** use `node:24` (full) or `node:24-alpine` — use `node:24-bookworm-slim` for the best balance of size and compatibility
- **DO NOT** use the legacy Python-based `docker-compose` binary — use `docker compose` (v2 plugin)
- **DO NOT** install npm devDependencies in the runtime image — use `npm ci --omit=dev`
- **DO NOT** run the container as root — use `USER node` directive
- **DO NOT** implement OpenClaw skill registration via Docker — skills run inside the gateway, but our runner is a separate service that communicates via env vars/stdout
- **DO NOT** implement the SaaS backend (.NET) Docker setup — that's Epic 5. This is runner-only
- **DO NOT** implement Kubernetes manifests or Helm charts — Docker Compose only for MVP
- **DO NOT** create an npm publish pipeline — this story is Docker-only distribution
- **DO NOT** write TypeScript code or tests in this story — it's all Docker/Bash/YAML/Markdown

### Previous Story Intelligence

**From Story 1.1:**
- Project lives in `runner/` subdirectory — the Dockerfile build context must be `../runner` (or copy from runner/)
- `package.json` has `"main": "./dist/index.js"` — this is the entry point for the Docker CMD
- SKILL.md must be included in the image for OpenClaw skill registration
- `codyft.config.yml` must be included as default config, but mountable for customization
- Build command: `rimraf dist && tsc`, Test: `node --test dist/**/*.test.js`
- `node_modules/` size is minimal (commander + yaml + dev deps only)

**From Story 1.2:**
- `codyft.config.yml` has the full 3-level config structure — this goes into `docker/config/` as a template
- `yaml` v2.8.2 is a runtime dependency — must be in the production image

**From Story 1.3:**
- Interfaces only, no new dependencies — no impact on Docker image

**From Story 1.4:**
- `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, and `CODYFT_SECRET_*` env vars must be passed to the Codyft container
- `OPENCLAW_CONTEXT` is injected by OpenClaw at runtime when triggering the skill
- `maskSecrets()` ensures no secrets leak in logs — important for Docker log drivers
- `src/secrets/` directory is new (not in original scaffold) — will exist when Story 1.4 is implemented

**Key patterns established:**
- ESM modules with `.js` extension imports
- Node.js 24 LTS as the target runtime
- `node:test` for built-in test runner
- `rimraf` for cross-platform clean builds

### Project Structure Notes

- Alignment with unified project structure: **NEW DIRECTORY** — `docker/` does not exist yet and is not in the Story 1.1 scaffold
- The `docker/` directory lives at the project ROOT (`C:\Source\codyft\docker/`), NOT inside `runner/`
- This is intentional: the Docker stack orchestrates the full ecosystem (OpenClaw + Codyft + Redis), not just the runner

**New files to create:**
- `docker/docker-compose.yml` — main Compose orchestration file
- `docker/codyft/Dockerfile` — Codyft runner image definition
- `docker/codyft/.dockerignore` — build exclusions
- `docker/.env.example` — environment variable template
- `docker/.gitignore` — prevent .env secret leakage
- `docker/config/codyft.config.yml` — default config for Docker deployment
- `docker/scripts/healthcheck.sh` — stack health verification
- `docker/install.sh` — one-command setup script
- `docker/test/test-task.yml` — validation task
- `docker/README.md` — comprehensive documentation

**No existing files to modify** — this is entirely new infrastructure.

### References

- [Source: docs/planning-artifacts/epics.md#Story 1.5] — Acceptance criteria and user story definition
- [Source: docs/planning-artifacts/epics.md#FR-A27] — Docker self-install script (docker-compose.yml for OpenClaw + Codyft)
- [Source: docs/planning-artifacts/architecture.md#Local Runner Internal Architecture] — Runner architecture that the Docker image packages
- [Source: docs/planning-artifacts/architecture.md#Architectural Boundaries & Integration Points] — OpenClaw as messaging layer, adapter pattern
- [Source: docs/planning-artifacts/prd.md#Section 8] — Distribution: Script automatisé Docker pour le Runner auto-hébergé
- [Source: docs/planning-artifacts/architecture.md#Starter Template Evaluation] — TS CLI starter selected for runner
- [Source: docs/implementation-artifacts/1-1-initialize-openclaw-skill-project.md] — Project scaffolding, package.json, build/test scripts
- [Source: docs/implementation-artifacts/1-2-configuration-system-3-level-inheritance.md] — Config system with codyft.config.yml
- [Source: docs/implementation-artifacts/1-4-openclaw-adapter-secrets-integration.md] — Secrets management, env vars, maskSecrets()

## Dev Agent Record

### Agent Model Used

Claude Opus 4.6 (claude-opus-4-6)

### Debug Log References

- Build verification: `npm run build` — 0 errors (TypeScript 5.9.3 strict)
- Test verification: `npm test` — 60/60 pass, 0 fail, 15 suites (no regressions from Stories 1.1-1.4)
- Shell scripts verified executable via `chmod +x`
- Directory structure verified via Glob (10 files created)

### Completion Notes List

- All 10 new files created in `docker/` directory at project root
- Dockerfile uses 3-stage multi-arch build pattern (deps → build → runtime)
- docker-compose.yml follows Compose Specification (no `version:` field), 3 services with healthchecks
- Redis is internal-only (no port exposure), OpenClaw exposes 8080
- Secrets flow via .env → docker-compose env vars → container process.env → SecretsManager/maskSecrets()
- healthcheck.sh verifies all 5 checks (OpenClaw, Redis, Codyft process, env vars, git/node)
- install.sh is idempotent with prerequisite checks, .env setup, health polling, and post-install summary
- test-task.yml targets octocat/Hello-World as review-only for safe first-run validation
- No TypeScript code modified — this story is infrastructure-only (Docker/Bash/YAML/Markdown)
- No new runtime dependencies introduced

### Change Log

| Date       | Change | Reason |
|------------|--------|--------|
| 2026-02-20 | Created 10 docker infrastructure files | Story 1.5 implementation — Tasks 1-8 |
| 2026-02-20 | Review #1: Fixed 6 issues (2H + 4M) | H1: LABEL before FROM, H2: unused CODYFT_VERSION, M1: set -e in healthcheck, M2: polling logic, M3: codyft healthcheck, M4: config sync |
| 2026-02-20 | Added integration test script | User request: docker compose integration validation |
| 2026-02-21 | Review #2: Fixed 4 issues (4M) | M1: WHOAMI \r sanitization, M2: eval quote fix, M3: healthcheck.sh cd, M4: wget replaces curl for OpenClaw healthcheck |
| 2026-02-21 | Added OPENCLAW_GATEWAY_TOKEN | Required by OpenClaw; added to .env.example, docker-compose.yml, install.sh, README; integration test auto-generates it |
| 2026-02-21 | Aligned scripts with restructured docker-compose.yml | Browser service added, codyft moved to profile "run", EXPECTED_HEALTHY=2, install.sh/healthcheck.sh/README updated |

### File List

| File | Action | Description |
|------|--------|-------------|
| `docker/codyft/Dockerfile` | Created | Multi-stage Dockerfile for Codyft runner (deps → build → runtime) |
| `docker/codyft/.dockerignore` | Created | Build exclusions (node_modules, dist, .git, tests, .env) |
| `docker/docker-compose.yml` | Created | 4-service stack: browser, openclaw, codyft (profile run), redis |
| `docker/.env.example` | Created | Template with ANTHROPIC_API_KEY, GITHUB_TOKEN, version pins |
| `docker/.gitignore` | Created | Prevents .env secret leakage to git |
| `docker/config/codyft.config.yml` | Created | Default config for Docker deployment (copy of runner defaults) |
| `docker/scripts/healthcheck.sh` | Created | Stack health verification (5 checks, structured output) |
| `docker/install.sh` | Created | One-command setup: prereqs, .env, compose up, health, summary |
| `docker/test/test-task.yml` | Created | Review-only test task for end-to-end validation |
| `docker/test/integration-test.sh` | Created | Full docker compose integration test (build, start, validate, teardown) |
| `docker/README.md` | Created | Comprehensive docs: quickstart, arch, config, troubleshooting |
