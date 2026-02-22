#!/usr/bin/env bash
# Codyft Stack Health Check
# Verifies that infrastructure services are operational
# and the codyft image is correctly built.
# Exit 0 = all OK, Exit 1 = critical failure.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR/.."

PASS=0
FAIL=0

check() {
  local name="$1"
  local cmd="$2"
  if eval "$cmd" > /dev/null 2>&1; then
    echo "[OK]   $name"
    PASS=$((PASS + 1))
  else
    echo "[FAIL] $name"
    FAIL=$((FAIL + 1))
  fi
}

echo "=== Codyft Stack Health Check ==="
echo ""

# Infrastructure checks
check "OpenClaw gateway" "docker compose exec -T openclaw wget -q --spider http://localhost:8080/health"
check "Redis" "docker compose exec -T redis redis-cli ping"
check "Browser" "docker compose ps browser --format '{{.State}}' | tr -d '\r' | grep -q running"

# Codyft image checks (one-shot run)
check "Codyft runner" "docker compose run --rm codyft node dist/index.js"
check "git available" "docker compose run --rm codyft git --version"
check "node available" "docker compose run --rm codyft node --version"

echo ""
echo "=== Results: $PASS passed, $FAIL failed ==="

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi
exit 0
