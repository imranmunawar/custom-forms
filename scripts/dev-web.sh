#!/usr/bin/env bash
# Reliable Next dev: free port 3000, wipe stale webpack chunks, then start.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/apps/web"
PORT="${PORT:-3000}"

# Only free this port; dev:demo:clean uses kill-demo-stack.sh for the full stack.
for _ in 1 2 3 4 5; do
  pids="$(lsof -ti :"$PORT" 2>/dev/null || true)"
  [[ -z "$pids" ]] && break
  kill -9 $pids 2>/dev/null || true
  sleep 0.4
done
sleep 1

rm -rf "$WEB/.next" "$WEB/.turbo" "$ROOT/node_modules/.cache"

cd "$WEB"
if next dev -h 2>&1 | grep -q -- '--turbo'; then
  exec next dev -p "$PORT" --turbo
fi
exec next dev -p "$PORT"