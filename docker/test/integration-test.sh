#!/usr/bin/env bash
# Codyft Docker Compose — Integration Test
# Builds, starts, validates, and tears down the full stack.
# Exit 0 = all checks passed, Exit 1 = failure.
#
# Usage:
#   bash docker/test/integration-test.sh
#
# Prerequisites:
#   - Docker daemon running
#   - docker/.env file configured (or .env.example will be copied)
#
# This script is safe to run repeatedly. It always tears down at the end.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
DOCKER_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$DOCKER_DIR"

PASS=0
FAIL=0
COMPOSE_UP=false
ENV_BACKUP=""

cleanup() {
  if [ "$COMPOSE_UP" = true ]; then
    echo ""
    echo "--- Tearing down stack ---"
    docker compose --profile run down --volumes --remove-orphans 2>/dev/null || true
  fi
  # Restore original .env if we backed it up
  if [ -n "${ENV_BACKUP:-}" ] && [ -f "${ENV_BACKUP}" ]; then
    mv "$ENV_BACKUP" .env
  else
    rm -f .env
  fi
}
trap cleanup EXIT

check() {
  local name="$1"
  local cmd="$2"
  if eval "$cmd" > /dev/null 2>&1; then
    echo "[PASS] $name"
    PASS=$((PASS + 1))
  else
    echo "[FAIL] $name"
    FAIL=$((FAIL + 1))
  fi
}

echo "=== Codyft Docker Compose Integration Test ==="
echo ""

# --- Phase 1: Prerequisites ---
echo "--- Phase 1: Prerequisites ---"

check "Docker installed" "command -v docker"
check "Docker Compose v2 available" "docker compose version"
check "Docker daemon running" "docker info"

if [ "$FAIL" -gt 0 ]; then
  echo ""
  echo "[ABORT] Prerequisites not met. Fix the above issues and retry."
  exit 1
fi

# Create a test-specific .env with generated values (always fresh)
if [ -f .env ]; then
  ENV_BACKUP=".env.bak.$$"
  cp .env "$ENV_BACKUP"
fi
GATEWAY_TOKEN=$(openssl rand -hex 32 2>/dev/null || od -An -tx1 -N32 /dev/urandom | tr -d ' \n')
cat > .env <<ENVEOF
ANTHROPIC_API_KEY=sk-ant-api03-test-placeholder-key-for-integration-testing-only
GITHUB_TOKEN=ghp_test_placeholder
OPENCLAW_GATEWAY_TOKEN=${GATEWAY_TOKEN}
TELEGRAM_BOT_TOKEN=
OPENCLAW_VERSION=latest
ENVEOF
echo "[INFO] Created test .env (OPENCLAW_GATEWAY_TOKEN generated)"

echo ""

# --- Phase 2: Build ---
echo "--- Phase 2: Build codyft image ---"

if docker compose --profile run build 2>&1; then
  echo "[PASS] docker compose build"
  PASS=$((PASS + 1))
else
  echo "[FAIL] docker compose build"
  FAIL=$((FAIL + 1))
  echo ""
  echo "[ABORT] Build failed. Cannot continue."
  exit 1
fi

echo ""

# --- Phase 3: Start infrastructure (browser, openclaw, redis) ---
echo "--- Phase 3: Start infrastructure ---"

docker compose up -d
COMPOSE_UP=true
echo "[PASS] docker compose up -d"
PASS=$((PASS + 1))

echo ""

# --- Phase 4: Wait for health (openclaw + redis) ---
echo "--- Phase 4: Wait for services to be healthy ---"

EXPECTED_HEALTHY=2
TIMEOUT=120
ELAPSED=0
while [ "$ELAPSED" -lt "$TIMEOUT" ]; do
  HEALTHY=$(docker compose ps --format '{{.Health}}' | tr -d '\r' | grep -c "healthy" || true)
  UNHEALTHY=$(docker compose ps --format '{{.Health}}' | tr -d '\r' | grep -c "unhealthy" || true)
  if [ "$HEALTHY" -ge "$EXPECTED_HEALTHY" ] && [ "$UNHEALTHY" -eq 0 ]; then
    break
  fi
  sleep 3
  ELAPSED=$((ELAPSED + 3))
done

if [ "$ELAPSED" -ge "$TIMEOUT" ]; then
  echo "[WARN] Timeout after ${TIMEOUT}s waiting for healthy services"
fi

echo ""

# --- Phase 5: Validate infrastructure ---
echo "--- Phase 5: Validate infrastructure ---"

# 5.1: Infrastructure containers running (browser, openclaw, redis)
RUNNING=$(docker compose ps --format '{{.State}}' | tr -d '\r' | grep -c "running" || true)
check "Infrastructure containers running (got $RUNNING)" "[ $RUNNING -ge 3 ]"

# 5.2: OpenClaw healthcheck passed
check "OpenClaw healthy" "docker compose ps openclaw --format '{{.Health}}' | tr -d '\r' | grep -q healthy"

# 5.3: Redis healthcheck passed
check "Redis healthy" "docker compose ps redis --format '{{.Health}}' | tr -d '\r' | grep -q healthy"

# 5.4: Redis responding to ping
check "Redis responds to PING" "docker compose exec -T redis redis-cli ping"

echo ""

# --- Phase 6: Validate codyft image (one-shot run) ---
echo "--- Phase 6: Validate codyft image ---"

# Run all checks in a single container to minimize Docker overhead
CODYFT_OUTPUT=$(docker compose run --rm --no-deps codyft sh -c '
  P=0; F=0
  chk() { if eval "$2" > /dev/null 2>&1; then echo "PASS $1"; P=$((P+1)); else echo "FAIL $1"; F=$((F+1)); fi; }
  chk "Codyft runner executes" "node dist/index.js"
  chk "git available" "git --version"
  chk "node available" "node --version"
  chk "ANTHROPIC_API_KEY set" "printenv ANTHROPIC_API_KEY"
  chk "GITHUB_TOKEN set" "printenv GITHUB_TOKEN"
  chk "Config volume mounted" "test -f /app/config/codyft.config.yml"
  chk "SKILL.md present" "test -f /app/SKILL.md"
  U=$(whoami)
  chk "Non-root user ($U)" "test $U = node"
  echo "SUMMARY $P $F"
' 2>/dev/null | tr -d '\r')

# Parse and display results
echo "$CODYFT_OUTPUT" | while IFS= read -r line; do
  case "$line" in
    PASS*) echo "[PASS] ${line#PASS }" ;;
    FAIL*) echo "[FAIL] ${line#FAIL }" ;;
  esac
done

# Extract summary counts
CODYFT_PASS=$(echo "$CODYFT_OUTPUT" | grep "^SUMMARY" | awk '{print $2}')
CODYFT_FAIL=$(echo "$CODYFT_OUTPUT" | grep "^SUMMARY" | awk '{print $3}')
PASS=$((PASS + ${CODYFT_PASS:-0}))
FAIL=$((FAIL + ${CODYFT_FAIL:-0}))

echo ""

# --- Phase 7: Teardown (handled by trap) ---
echo "--- Phase 7: Teardown ---"
# cleanup runs via EXIT trap

# --- Results ---
echo ""
echo "=== Integration Test Results: $PASS passed, $FAIL failed ==="

if [ "$FAIL" -gt 0 ]; then
  echo ""
  echo "Some checks failed. Review output above for details."
  exit 1
fi

echo ""
echo "All integration checks passed."
exit 0
