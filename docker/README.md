# Codyft Docker Stack

One-command Docker installation for the full Codyft + OpenClaw stack.

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/your-org/codyft.git
cd codyft/docker

# 2. Configure your API keys
cp .env.example .env
# Edit .env with your ANTHROPIC_API_KEY, GITHUB_TOKEN, and OPENCLAW_GATEWAY_TOKEN

# 3. Start the stack
bash install.sh
```

## Prerequisites

- **Docker Engine 24+** with Compose v2 plugin (`docker compose`)
- **Anthropic API key** for Claude Code CLI execution
- **GitHub personal access token** for git push and PR creation
- **Telegram Bot token** (optional) for OpenClaw messaging integration

## Architecture

```
+--------------------------------------------------+
|               docker compose up -d                |
+--------------------------------------------------+
|                                                  |
|  +--------------+  +--------------+             |
|  |   OpenClaw   |  |   Browser    |             |
|  |   Gateway    |->|  (headless)  |             |
|  |  (port 8080) |  |  shm_size 2g |             |
|  +------+-------+  +--------------+             |
|         |                                        |
|         v                                        |
|  +--------------+     +--------------+           |
|  |    Redis     |     |   Codyft     |           |
|  |  (internal)  |     |   Runner     |  profile  |
|  +--------------+     |  (Node.js)   |  "run"    |
|                       +--------------+           |
|                                                  |
|  Network: codyft-internal (bridge)               |
|  Volumes: browser_data, openclaw_data, redis_data|
+--------------------------------------------------+
  External:
  - Telegram Bot API (via OpenClaw)
  - GitHub API (via Codyft runner)
  - Anthropic API (via Codyft runner)
```

> **Note:** The `codyft` service uses Docker Compose `profiles: [run]`. It does not start with `docker compose up -d`. Use `docker compose --profile run up -d` to include it, or `docker compose run --rm codyft` for one-shot execution.

## Configuration

### Environment Variables (.env)

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | API key for Claude Code CLI |
| `GITHUB_TOKEN` | Yes | Token for git push and PR creation |
| `OPENCLAW_GATEWAY_TOKEN` | Yes | Gateway auth token (`openssl rand -hex 32`) |
| `TELEGRAM_BOT_TOKEN` | No | Telegram bot for OpenClaw messaging |
| `OPENCLAW_VERSION` | No | Pin OpenClaw image version (default: latest) |

### Config File (config/codyft.config.yml)

The `docker/config/codyft.config.yml` file is mounted read-only into the Codyft container. Customize autonomy levels, branch strategies, notifications, and per-project overrides.

Secrets are NEVER stored in config files. They are injected via `.env` and Docker environment variables.

## Useful Commands

```bash
# Start infrastructure (browser, openclaw, redis)
docker compose up -d

# Start full stack including codyft runner
docker compose --profile run up -d

# Stop the stack
docker compose --profile run down

# Run codyft one-shot (without keeping it running)
docker compose run --rm codyft node dist/index.js

# View logs
docker compose logs -f
docker compose logs openclaw   # OpenClaw only

# Check service status
docker compose ps

# Run health check
bash scripts/healthcheck.sh

# Rebuild codyft image after code changes
docker compose --profile run build

# Run integration test (builds, starts, validates, tears down)
bash test/integration-test.sh
```

## Troubleshooting

### Port 8080 already in use

Change the OpenClaw port mapping in `docker-compose.yml`:
```yaml
ports:
  - "9090:8080"  # Use port 9090 instead
```

### Missing API keys

Ensure `.env` contains valid values for `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, and `OPENCLAW_GATEWAY_TOKEN`. Run `bash scripts/healthcheck.sh` to verify.

### Health check failures

```bash
docker compose logs openclaw   # Check OpenClaw startup
docker compose logs codyft     # Check Codyft runner
docker compose logs redis      # Check Redis
```

### Container won't start

```bash
docker compose --profile run down   # Clean stop
docker compose --profile run up -d  # Rebuild and restart
```

## Multi-Arch Builds

To build images for both amd64 and arm64:

```bash
docker buildx create --use
docker buildx build --platform linux/amd64,linux/arm64 -t codyft:latest docker/codyft/
```

## VPS Deployment

1. Copy the `docker/` directory to your VPS
2. Copy `runner/` for the build context (or use a pre-built image)
3. Configure `.env` with production API keys
4. Run `bash install.sh`
5. Set up a reverse proxy (nginx/caddy) for HTTPS on port 8080 if needed
6. Configure your Telegram bot via the OpenClaw web UI at `http://your-vps:8080`
