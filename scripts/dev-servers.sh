#!/usr/bin/env bash
# Start/stop all three ai-teacher dev servers (python service, express backend, vite frontend)
# in the background, so you don't need three terminals open.
#
# Usage:
#   scripts/dev-servers.sh start   # launch all three, logs go to .dev/*.log
#   scripts/dev-servers.sh stop    # kill all three
#   scripts/dev-servers.sh status  # show which are up + tail of logs

set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"

LOG_DIR="$ROOT/.dev"
PID_DIR="$ROOT/.dev/pids"
mkdir -p "$LOG_DIR" "$PID_DIR"

SERVICES="ai_teacher backend frontend"

start_one() {
  local name="$1" dir="$2" cmd="$3" port="$4"
  local pidfile="$PID_DIR/$name.pid"
  if lsof -ti ":$port" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "$name already running (something is listening on :$port)"
    return
  fi
  ( cd "$ROOT/$dir" && eval "$cmd" > "$LOG_DIR/$name.log" 2>&1 & echo $! > "$pidfile" )
  echo "$name starting (port $port), logs: .dev/$name.log"
}

wait_for_port() {
  local port="$1" name="$2"
  for _ in $(seq 1 30); do
    if curl -sf "http://localhost:$port" -o /dev/null 2>/dev/null || lsof -i ":$port" -sTCP:LISTEN >/dev/null 2>&1; then
      echo "$name is up on :$port"
      return 0
    fi
    sleep 1
  done
  echo "$name did NOT come up on :$port — check $LOG_DIR/$name.log" >&2
  return 1
}

case "${1:-}" in
  start)
    start_one ai_teacher ai_teacher_service ".venv/bin/uvicorn ai_teacher_service.main:app --port 8000 --app-dir .." 8000
    start_one backend backend "npm start" 3000
    start_one frontend frontend "npm run dev -- --port 5173" 5173
    wait_for_port 8000 ai_teacher
    wait_for_port 3000 backend
    wait_for_port 5173 frontend
    ;;
  stop)
    # kill whatever's actually listening on each port — nodemon/npm spawn
    # child processes, so the pidfile's top-level pid alone isn't reliable
    for name_port in ai_teacher:8000 backend:3000 frontend:5173; do
      name="${name_port%%:*}"; port="${name_port##*:}"
      pids="$(lsof -ti ":$port" 2>/dev/null || true)"
      if [ -n "$pids" ]; then
        echo "$pids" | xargs kill 2>/dev/null
        echo "stopped $name (pid(s) $pids)"
      else
        echo "$name not running"
      fi
      rm -f "$PID_DIR/$name.pid"
    done
    ;;
  status)
    for name_port in ai_teacher:8000 backend:3000 frontend:5173; do
      name="${name_port%%:*}"; port="${name_port##*:}"
      if lsof -i ":$port" -sTCP:LISTEN >/dev/null 2>&1; then
        echo "$name: UP on :$port"
      else
        echo "$name: DOWN"
      fi
    done
    ;;
  *)
    echo "usage: $0 {start|stop|status}" >&2
    exit 1
    ;;
esac
