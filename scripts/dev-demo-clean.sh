#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOCKDIR="${TMPDIR:-/tmp}/wurqi-custom-forms-dev.lockd"

if ! mkdir "$LOCKDIR" 2>/dev/null; then
  echo "Another dev:demo:clean is already running (lock: $LOCKDIR)."
  echo "If that is stale, run: rm -rf \"$LOCKDIR\" and try again."
  exit 1
fi
trap 'rm -rf "$LOCKDIR"' EXIT INT TERM

bash "$ROOT/scripts/kill-demo-stack.sh"

rm -rf "$ROOT/apps/web/.next" "$ROOT/apps/web/.turbo" "$ROOT/node_modules/.cache"
cd "$ROOT"
export STORAGE_DRIVER=memory
export ALLOW_DEV_AUTH=true
exec npm run dev:demo