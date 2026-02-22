---
name: codyft
description: Autonomous coding orchestration — delegate tasks, agents code while you sleep
version: 0.1.0
metadata:
  openclaw:
    env:
      - ANTHROPIC_API_KEY
      - GITHUB_TOKEN
      - CODYFT_SECRET_*
    tools:
      required:
        - git
        - node
---

# Codyft

> Your code keeps drifting.

## What it does

Codyft orchestrates AI coding agents (Claude Code) to execute tasks autonomously. Define your tasks in the evening, the agent codes while you sleep, and an actionable Morning Report awaits you on Telegram.

## Features

- **Sleep Queue** — Queue coding tasks via YAML or messaging
- **Night Engine** — Isolated git workflow, agent execution, Check Gate validation
- **Morning Report** — Structured report with status, costs, and PR links
- **3-Level Config** — Global > Project > Task configuration inheritance
- **Agent-Agnostic** — Abstract AgentRunner interface (MVP: Claude Code CLI)

## Environment Variables

Secrets are injected via OpenClaw encrypted environment variables. They are NEVER stored in `codyft.config.yml` or any configuration file.

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | API key for Claude Code CLI execution |
| `GITHUB_TOKEN` | Yes | Token for git push and PR creation |
| `CODYFT_SECRET_*` | No | Wildcard pattern for user-defined additional secrets |

All secret values are automatically masked (`***`) in log output and outgoing messages.

## Usage

### As OpenClaw Skill

```bash
openclaw skill install codyft
```

Then send a message via Telegram to trigger task execution.

### As Standalone CLI

```bash
codyft run --file task.yml
```
