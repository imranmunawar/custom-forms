#!/usr/bin/env bash
# Stop all demo API/web processes for this repo and free ports 3000 + 3001.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

pkill -f "concurrently -n api,web" 2>/dev/null || true
pkill -f "${ROOT}.*next dev" 2>/dev/null || true
pkill -f "${ROOT}.*nest start" 2>/dev/null || true
pkill -f "npm run dev:demo" 2>/dev/null || true
pkill -f "dev-demo-clean.sh" 2>/dev/null || true

for port in 3000 3001; do
  for _ in 1 2 3 4 5 6; do
    pids="$(lsof -ti :"$port" 2>/dev/null || true)"
    if [[ -z "$pids" ]]; then
      break
    fi
    kill -9 $pids 2>/dev/null || true
    sleep 0.4
  done
done

sleep 1