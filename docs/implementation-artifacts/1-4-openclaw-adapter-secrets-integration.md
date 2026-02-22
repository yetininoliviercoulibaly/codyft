# Story 1.4: OpenClaw Adapter & Secrets Integration

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want the OpenClaw adapter to receive incoming task messages and send outgoing notifications via Telegram,
So that the runner can be triggered and can communicate results through the user's preferred messaging channel.

## Acceptance Criteria

1. **Given** the OpenClaw skill receives a message from Telegram
   **When** `openclaw-adapter.ts` processes the incoming message
   **Then** it extracts the raw task input and passes it to the Sleep Queue parser
   **And** acknowledges receipt back to the user via OpenClaw

2. **Given** the runner needs to send a notification (e.g., task started, error alert)
   **When** `openclaw-adapter.ts` sends an outgoing message
   **Then** the message is delivered via OpenClaw → Telegram channel
   **And** the message contains no secrets or API keys (log masking enforced)

3. **Given** the runner needs API credentials (Anthropic key, GitHub token)
   **When** it requests secrets at runtime
   **Then** secrets are injected via OpenClaw encrypted environment variables
   **And** secrets are NEVER read from `codyft.config.yml`
   **And** secrets are NEVER logged in plaintext (masked as `***` in all log output)

## Tasks / Subtasks

- [x] Task 1: Implement secrets manager module (AC: #3)
  - [x] 1.1: Create `src/secrets/secrets-manager.ts` with `SecretsManager` class
  - [x] 1.2: Implement `getSecret(name: string): string | undefined` — reads from `process.env[name]`
  - [x] 1.3: Implement `requireSecret(name: string): string` — throws clear error if missing: `"Required secret '{name}' not found in environment. Ensure it is set via OpenClaw encrypted env vars."`
  - [x] 1.4: Implement `getAnthropicKey(): string` — calls `requireSecret('ANTHROPIC_API_KEY')`
  - [x] 1.5: Implement `getGithubToken(): string` — calls `requireSecret('GITHUB_TOKEN')`
  - [x] 1.6: Implement `listAvailableSecrets(): string[]` — returns names of known env vars that are set (for diagnostics, NEVER log values)
  - [x] 1.7: Create `src/secrets/` directory (new directory, not in Story 1.1 scaffold — this is intentional)

- [x] Task 2: Implement log masking utility (AC: #2, #3)
  - [x] 2.1: Create `src/logger/mask.ts` with `maskSecrets(text: string): string` function
  - [x] 2.2: Build a list of known secret values at runtime by reading `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, and any env var prefixed with `CODYFT_SECRET_`
  - [x] 2.3: Replace ALL occurrences of secret values in the input text with `***`
  - [x] 2.4: Handle partial matches — if a secret appears as a substring, mask it
  - [x] 2.5: Handle edge case: if no secrets are loaded, return text unchanged
  - [x] 2.6: This function MUST be called before ANY log output or message send — it is the security gate

- [x] Task 3: Implement OpenClaw adapter (AC: #1, #2)
  - [x] 3.1: Replace the stub `OpenClawAdapter` class in `src/adapters/openclaw-adapter.ts` with full implementation
  - [x] 3.2: The class implements `MessagingAdapter` interface (from Story 1.3 `src/adapters/messaging-adapter.ts`)
  - [x] 3.3: Constructor accepts `openclawContext: string` (the raw JSON string from `process.env.OPENCLAW_CONTEXT`)
  - [x] 3.4: Implement `receiveMessage()`:
    - Parse `OPENCLAW_CONTEXT` JSON to extract: `message.text`, `message.from`, `message.timestamp`, `channel` (telegram/whatsapp)
    - Return `IncomingMessage` with extracted fields
    - If no context or no message, return `null`
  - [x] 3.5: Implement `sendMessage(message: OutgoingMessage)`:
    - Format message content (apply `maskSecrets()` before sending)
    - Write to `stdout` in OpenClaw response format: `JSON.stringify({ type: 'message', content: maskedContent })`
    - OpenClaw reads the skill's stdout to relay messages to Telegram
  - [x] 3.6: Implement `acknowledge(messageId: string)`:
    - Write acknowledgment to stdout: `JSON.stringify({ type: 'ack', messageId })`
  - [x] 3.7: All outgoing content MUST pass through `maskSecrets()` — no exceptions

- [x] Task 4: Wire OpenClaw adapter into index.ts entry point (AC: #1)
  - [x] 4.1: Update `src/index.ts` to create `OpenClawAdapter` when `OPENCLAW_CONTEXT` env var is present
  - [x] 4.2: Parse incoming message and log receipt (masked)
  - [x] 4.3: Acknowledge receipt back to user via adapter
  - [x] 4.4: Pass raw task input to console for now (Sleep Queue parser is Story 2.1)
  - [x] 4.5: Keep the "no context" graceful exit for standalone invocation

- [x] Task 5: Update SKILL.md with secrets documentation (AC: #3)
  - [x] 5.1: Update `runner/SKILL.md` metadata to list all required env vars
  - [x] 5.2: Add `CODYFT_SECRET_*` wildcard pattern documentation
  - [x] 5.3: Document in the markdown body that secrets are NEVER stored in config files

- [x] Task 6: Write unit tests (AC: #1, #2, #3)
  - [x] 6.1: Create `src/secrets/secrets-manager.test.ts`:
    - Test: `getSecret` returns env var value when set
    - Test: `getSecret` returns `undefined` when not set
    - Test: `requireSecret` throws when env var missing
    - Test: `requireSecret` returns value when env var present
    - Test: `getAnthropicKey` delegates to `requireSecret('ANTHROPIC_API_KEY')`
    - Test: `getGithubToken` delegates to `requireSecret('GITHUB_TOKEN')`
  - [x] 6.2: Create `src/logger/mask.test.ts`:
    - Test: masks known secret values in text
    - Test: masks multiple secrets in same string
    - Test: masks partial matches (substring)
    - Test: returns unchanged text when no secrets loaded
    - Test: handles empty string input
  - [x] 6.3: Create `src/adapters/openclaw-adapter.test.ts`:
    - Test: `receiveMessage` parses valid OPENCLAW_CONTEXT JSON
    - Test: `receiveMessage` returns null when no context
    - Test: `sendMessage` outputs masked JSON to stdout
    - Test: `sendMessage` never outputs raw secrets
    - Test: `acknowledge` outputs ack JSON
  - [x] 6.4: All tests use Node.js built-in test runner (`node:test` + `node:assert`)

## Dev Notes

### Critical Architecture Context

This is Story 1.4 — the **OpenClaw integration layer** that connects the runner to the messaging ecosystem. This story turns Codyft from a standalone CLI tool into a true OpenClaw skill that can be triggered from Telegram and respond via messaging channels.

**Two critical subsystems in this story:**
1. **OpenClaw Adapter** — implements `MessagingAdapter` interface (from Story 1.3) for the OpenClaw ecosystem
2. **Secrets Manager** — ensures secrets are NEVER exposed in logs, messages, or config files

**Security is the #1 priority in this story.** The secrets masking function is a security gate that ALL outgoing text must pass through. A single unmasked secret in a log or Telegram message is a security incident.

### Architecture Patterns & Constraints

**OpenClaw Communication Model:**
```
Telegram User → OpenClaw Gateway → OPENCLAW_CONTEXT env var → index.ts → OpenClawAdapter
                                                                              ↓
OpenClawAdapter.sendMessage() → stdout JSON → OpenClaw Gateway → Telegram User
```

- OpenClaw injects context via `OPENCLAW_CONTEXT` environment variable (JSON string)
- The skill communicates back by writing JSON to stdout
- OpenClaw reads stdout and relays messages to the user's Telegram channel
- This is a **request-response model** — not a long-running WebSocket connection

**OPENCLAW_CONTEXT JSON structure (expected format):**
```json
{
  "channel": "telegram",
  "message": {
    "text": "Lance DELG-042 sur deleggo, mode strict",
    "from": "Olivier",
    "timestamp": "2026-02-20T23:30:00Z",
    "messageId": "msg_abc123"
  },
  "skill": {
    "name": "codyft",
    "version": "0.1.0"
  }
}
```

**Stdout Response Format:**
```json
{ "type": "message", "content": "Task received: DELG-042. Starting execution..." }
{ "type": "ack", "messageId": "msg_abc123" }
```

**Secrets Management Architecture:**
```
OpenClaw Vault (encrypted) → process.env → SecretsManager → Runner modules
                                                ↓
                                          maskSecrets() → All log/message output
```

- Secrets are injected by OpenClaw as encrypted environment variables
- The runner reads them via `process.env` at runtime
- `SecretsManager` is the single access point — modules NEVER read `process.env` directly for secrets
- `maskSecrets()` is called on ALL outgoing text (logs, messages, reports)

**Known Secret Environment Variables:**
- `ANTHROPIC_API_KEY` — required for Claude Code CLI execution
- `GITHUB_TOKEN` — required for git push and PR creation
- `CODYFT_SECRET_*` — wildcard for user-defined additional secrets

### Technical Stack Requirements

**No new dependencies** — uses only Node.js built-ins (`process.env`, `JSON.parse`, `JSON.stringify`).

**Existing Stack (from Stories 1.1 + 1.2 + 1.3):**
- Node.js >= 20, TypeScript 5.9.3, ESM modules, strict mode
- `MessagingAdapter` interface from `src/adapters/messaging-adapter.ts` (Story 1.3)
- `IncomingMessage`, `OutgoingMessage` types from Story 1.3
- `maskSecrets()` is a pure function — no external dependencies
- Build: `rimraf dist && tsc`, Test: `node --test dist/**/*.test.js`

**Naming Conventions (MUST follow):**
- Files: `kebab-case` (e.g., `secrets-manager.ts`, `mask.ts`)
- Classes: `PascalCase` (e.g., `SecretsManager`, `OpenClawAdapter`)
- Functions: `camelCase` (e.g., `maskSecrets`, `getAnthropicKey`)

**Import patterns:**
- `import { MessagingAdapter, IncomingMessage, OutgoingMessage } from './messaging-adapter.js'`
- `import { maskSecrets } from '../logger/mask.js'`
- `import { SecretsManager } from '../secrets/secrets-manager.js'`

### What NOT To Do

- **DO NOT** read secrets from `codyft.config.yml` — secrets come ONLY from environment variables
- **DO NOT** log secret values in any form (debug, info, error) — always use `maskSecrets()` before logging
- **DO NOT** implement the Sleep Queue parser — that's Story 2.1. Just pass raw task input for now
- **DO NOT** implement Telegram API directly — OpenClaw handles Telegram communication. The adapter only reads/writes to `OPENCLAW_CONTEXT` and stdout
- **DO NOT** add `dotenv` or any env file loading — secrets come from OpenClaw's encrypted vault at runtime
- **DO NOT** implement WhatsApp/Discord support — that's Story 6.5. Only handle the generic OpenClaw context format
- **DO NOT** cache secrets in memory beyond a single `SecretsManager` instance — read fresh from env when needed
- **DO NOT** create a `src/utils/` directory — the mask function goes in `src/logger/mask.ts` since it's a logging concern
- **DO NOT** import `SecretsManager` in the adapter — the adapter uses `maskSecrets()` for output masking. Secrets access for API keys happens in the engine modules (Story 2.3+)

### Previous Story Intelligence

**From Story 1.1:**
- `src/index.ts` has basic OpenClaw context detection (`process.env['OPENCLAW_CONTEXT']`) — needs to be enhanced
- SKILL.md exists with `ANTHROPIC_API_KEY` and `GITHUB_TOKEN` in metadata
- `src/adapters/openclaw-adapter.ts` exists as stub (or typed stub from Story 1.3)
- `src/logger/` directory exists with `audit-logger.ts` placeholder

**From Story 1.2:**
- Config system available — secrets warning in `codyft.config.yml` already present
- `resolveConfig()` function available for any config lookups

**From Story 1.3:**
- `MessagingAdapter` interface defined in `src/adapters/messaging-adapter.ts`
- `OpenClawAdapter` is a typed stub implementing `MessagingAdapter` — replace with full implementation
- `IncomingMessage` and `OutgoingMessage` types available
- Pattern: ESM imports with `.js` extension, `node:test` for tests, JSDoc header comments

**Key patterns established:**
- Classes implement interfaces via `implements` keyword
- All async methods return `Promise<T>`
- Tests in same directory as source: `*.test.ts`
- No barrel exports — import directly from module files

### Project Structure Notes

- Alignment with unified project structure: **PARTIAL** — need to create `src/secrets/` directory (not in original scaffold)
- `src/logger/mask.ts` goes in existing `src/logger/` directory
- `src/adapters/openclaw-adapter.ts` replaces existing stub/typed-stub

**New files to create:**
- `runner/src/secrets/secrets-manager.ts` — secrets access layer
- `runner/src/secrets/secrets-manager.test.ts` — unit tests
- `runner/src/logger/mask.ts` — log masking utility
- `runner/src/logger/mask.test.ts` — unit tests
- `runner/src/adapters/openclaw-adapter.test.ts` — unit tests

**Files to modify:**
- `runner/src/adapters/openclaw-adapter.ts` — replace stub with full implementation
- `runner/src/index.ts` — wire OpenClaw adapter into entry point
- `runner/SKILL.md` — update secrets documentation

### References

- [Source: docs/planning-artifacts/epics.md#Story 1.4] — Acceptance criteria and user story definition
- [Source: docs/planning-artifacts/epics.md#FR-A20] — OpenClaw skill (installable via openclaw skill install)
- [Source: docs/planning-artifacts/epics.md#FR-A21] — OpenClaw adapter (messaging IN/OUT)
- [Source: docs/planning-artifacts/epics.md#FR-A22] — OpenClaw secrets system (encrypted env vars)
- [Source: docs/planning-artifacts/architecture.md#Architectural Boundaries & Integration Points] — Adapter layer design
- [Source: docs/planning-artifacts/architecture.md#Local Runner Internal Architecture] — OpenClaw as messaging layer
- [Source: docs/planning-artifacts/prd.md#NFR3] — Zero-Secret: no API key in plaintext
- [Source: docs/implementation-artifacts/1-1-initialize-openclaw-skill-project.md] — SKILL.md format, index.ts entry point
- [Source: docs/implementation-artifacts/1-3-agnostic-abstractions-agentrunner-adapters-modes.md] — MessagingAdapter interface contract

## Dev Agent Record

### Agent Model Used

Claude Opus 4.6

### Debug Log References

- `npm run build` — 0 errors, 0 warnings
- `npm test` — 60 tests, 60 pass, 0 fail (cumulative: 14 Story 1.2 + 21 Story 1.3 + 25 Story 1.4)
- TypeScript compile fix: Updated `messaging-adapter.test.ts` — `new OpenClawAdapter()` → `new OpenClawAdapter('{}')` (constructor now requires context string)
- TypeScript compile fix: `msg.text` non-null assertion in `receiveMessage()` (guarded by null check above)

### Completion Notes List

- Task 1: SecretsManager class — `getSecret`, `requireSecret`, `getAnthropicKey`, `getGithubToken`, `listAvailableSecrets`
- Task 2: `maskSecrets()` function — collects secret values, sorts longest-first, replaces with `***` using split/join (avoids regex escaping)
- Task 3: OpenClawAdapter full implementation — constructor parses OPENCLAW_CONTEXT JSON, `receiveMessage` extracts IncomingMessage, `sendMessage` masks via `maskSecrets()` and writes JSON to stdout, `acknowledge` writes ack JSON
- Task 4: `index.ts` wired — async main, creates OpenClawAdapter when OPENCLAW_CONTEXT present, parses message, acknowledges, logs masked output
- Task 5: SKILL.md updated — `CODYFT_SECRET_*` wildcard in metadata, Environment Variables table, secrets-never-in-config note
- Task 6: 25 unit tests — 11 secrets-manager, 7 mask, 7 openclaw-adapter

### Change Log

- Story 1.4 implemented: SecretsManager, maskSecrets, OpenClawAdapter full impl, index.ts wiring, SKILL.md secrets docs, 25 unit tests
- Code review #1 fixes (H1: exported KNOWN_SECRETS/SECRET_PREFIX from secrets-manager, imported in mask.ts to deduplicate; M1: acknowledge() now masks messageId via maskSecrets(); M2: no-context console.log wrapped in maskSecrets(); M3: renamed obsolete "(stub)" test names in messaging-adapter.test.ts)
- Code review #2 fixes (M1: main() .catch() with masked error and process.exitCode=1; M2: messaging-adapter.test.ts intercepts stdout in sendMessage/acknowledge tests to stop pollution)

### File List

**New files:**
- `runner/src/secrets/secrets-manager.ts` — SecretsManager class
- `runner/src/secrets/secrets-manager.test.ts` — 11 unit tests
- `runner/src/logger/mask.ts` — maskSecrets() security gate function
- `runner/src/logger/mask.test.ts` — 7 unit tests
- `runner/src/adapters/openclaw-adapter.test.ts` — 7 unit tests

**Modified files:**
- `runner/src/adapters/openclaw-adapter.ts` — replaced stub with full implementation
- `runner/src/adapters/messaging-adapter.test.ts` — updated OpenClawAdapter constructor calls
- `runner/src/index.ts` — async main, OpenClaw adapter wiring
- `runner/SKILL.md` — secrets documentation, CODYFT_SECRET_* wildcard
