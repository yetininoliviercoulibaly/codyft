#!/usr/bin/env bash
# Codyft — One-Command Docker Installation
# Sets up OpenClaw + Codyft runner + Redis with a single command.
# Safe to run multiple times (idempotent).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "=== Codyft Docker Stack Installer ==="
echo ""

# 1. Check prerequisites
echo "Checking prerequisites..."

if ! command -v docker &> /dev/null; then
  echo "[FAIL] Docker is not installed. Install Docker Engine: https://docs.docker.com/engine/install/"
  exit 1
fi
echo "[OK]   Docker installed"

if ! docker compose version &> /dev/null; then
  echo "[FAIL] Docker Compose v2 not available. Ensure 'docker compose' plugin is installed."
  exit 1
fi
echo "[OK]   Docker Compose v2 available"

if ! docker info &> /dev/null 2>&1; then
  echo "[FAIL] Docker daemon is not running. Start Docker and try again."
  exit 1
fi
echo "[OK]   Docker daemon running"
echo ""

# 2. Set up .env file
if [ ! -f .env ]; then
  echo "Creating .env from .env.example..."
  cp .env.example .env
  echo ""
  echo "*** IMPORTANT: Edit docker/.env and fill in your API keys ***"
  echo "  Required: ANTHROPIC_API_KEY, GITHUB_TOKEN, OPENCLAW_GATEWAY_TOKEN"
  echo "  Generate gateway token: openssl rand -hex 32"
  echo "  Optional: TELEGRAM_BOT_TOKEN"
  echo ""
  echo "After editing .env, re-run this script."
  exit 0
fi
echo "[OK]   .env file exists"
echo ""

# 3. Start the stack
echo "Starting Docker stack..."
docker compose up -d

# 4. Wait for services to be healthy (openclaw and redis have healthchecks)
echo ""
echo "Waiting for services to be healthy..."
EXPECTED_HEALTHY=2
TIMEOUT=120
ELAPSED=0
while [ "$ELAPSED" -lt "$TIMEOUT" ]; do
  # Count services reporting "healthy" (openclaw, redis)
  HEALTHY=$(docker compose ps --format '{{.Health}}' | grep -c "healthy" || true)
  UNHEALTHY=$(docker compose ps --format '{{.Health}}' | grep -c "unhealthy" || true)
  if [ "$HEALTHY" -ge "$EXPECTED_HEALTHY" ] && [ "$UNHEALTHY" -eq 0 ]; then
    break
  fi
  sleep 3
  ELAPSED=$((ELAPSED + 3))
done

if [ "$ELAPSED" -ge "$TIMEOUT" ]; then
  echo "[WARN] Timeout waiting for services ($ELAPSED s). Running health check anyway..."
fi

echo ""

# 5. Run health check
echo "Running health check..."
echo ""
if bash scripts/healthcheck.sh; then
  echo ""
  echo "=== Codyft stack is ready! ==="
  echo ""
  echo "Next steps:"
  echo "  1. Set up Telegram bot via OpenClaw: http://localhost:8080"
  echo "  2. Run a test task: docker compose run --rm codyft node dist/index.js"
  echo "  3. Send a message via Telegram to trigger Codyft"
  echo ""
  echo "Useful commands:"
  echo "  docker compose logs -f       # Follow logs"
  echo "  docker compose ps            # Check service status"
  echo "  docker compose down          # Stop the stack"
  echo "  bash scripts/healthcheck.sh  # Re-run health check"
else
  echo ""
  echo "[WARN] Some health checks failed. Check the output above."
  echo "  docker compose logs          # View service logs for details"
fi
