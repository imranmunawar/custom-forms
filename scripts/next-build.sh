#!/usr/bin/env bash
# Do not run `next build` while `next dev` is listening — it corrupts the dev .next tree.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/apps/web"

if lsof -ti :3000 >/dev/null 2>&1; then
  echo "Refusing to build: something is listening on port 3000 (usually next dev)." >&2
  echo "Stop the dev server first, then build. Quick fix: npm run dev:demo:clean" >&2
  exit 1
fi

cd "$WEB"
exec next build "$@"