#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/apps/web"
PORT="${PORT:-3000}"

for pid in $(lsof -ti :"$PORT" 2>/dev/null || true); do
  kill "$pid" 2>/dev/null || true
done
sleep 1

rm -rf "$WEB/.next"
cd "$ROOT"
npm run prepare:packages
npm run dev -w @wurqi/web