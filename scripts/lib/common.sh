#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# OmniStock - Common Shell Library
# Shared functions for start.sh / clean.sh (local and Docker)
# =============================================================================

# --- Paths -------------------------------------------------------------------
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
RUN_DIR="$ROOT_DIR/.run"
CREATED="$RUN_DIR/created.txt"
DOCKER_CREATED="$RUN_DIR/docker-created.txt"
LOG_DIR="$RUN_DIR/logs"

# --- Colors & Unicode --------------------------------------------------------
if [[ -t 1 ]] && [[ "${TERM:-}" != "dumb" ]]; then
  C_RED=$'\033[0;31m'; C_GREEN=$'\033[0;32m'; C_YELLOW=$'\033[1;33m'
  C_BLUE=$'\033[0;34m'; C_MAGENTA=$'\033[0;35m'; C_CYAN=$'\033[0;36m'
  C_BOLD=$'\033[1m'; C_DIM=$'\033[2m'; C_OFF=$'\033[0m'
  # Unicode spinners
  SPINNER_FRAMES=('⠋' '⠙' '⠹' '⠸' '⠼' '⠴' '⠦' '⠧' '⠇' '⠏')
  CHECK="✓"; CROSS="✗"; ARROW="➜"; INFO="ℹ"; WARN_ICON="⚠"; GEAR="⚙"
else
  C_RED=''; C_GREEN=''; C_YELLOW=''; C_BLUE=''; C_MAGENTA=''; C_CYAN=''
  C_BOLD=''; C_DIM=''; C_OFF=''
  SPINNER_FRAMES=('.' 'o' 'O' 'o')
  CHECK="[OK]"; CROSS="[X]"; ARROW="->"; INFO="[i]"; WARN_ICON="[!]"; GEAR="[*]"
fi

# --- Logging -----------------------------------------------------------------
LOG_LEVEL="${LOG_LEVEL:-info}"  # debug, info, warn, error
LOG_FILE="${LOG_FILE:-}"

_log() {
  local level="$1"; shift
  local color="$1"; shift
  local icon="$1"; shift
  local msg="$*"
  local timestamp
  timestamp="$(date '+%H:%M:%S')"

  # Check log level
  case "$LOG_LEVEL" in
    debug) ;;
    info) [[ "$level" == "debug" ]] && return 0 ;;
    warn) [[ "$level" =~ ^(debug|info)$ ]] && return 0 ;;
    error) [[ "$level" != "error" ]] && return 0 ;;
  esac

  local formatted="${C_DIM}${timestamp}${C_OFF} ${color}${icon}${C_OFF} ${msg}"
  printf '%s\n' "$formatted"

  if [[ -n "$LOG_FILE" ]]; then
    printf '%s %s %s\n' "$timestamp" "$icon" "$msg" >> "$LOG_FILE"
  fi
}

debug() { _log "debug" "$C_MAGENTA" "$GEAR" "$@"; }
log()   { _log "info"  "$C_BLUE"  "$ARROW" "$@"; }
ok()    { _log "info"  "$C_GREEN" "$CHECK" "$@"; }
warn()  { _log "warn"  "$C_YELLOW" "$WARN_ICON" "$@"; }
fail()  { _log "error" "$C_RED"   "$CROSS" "$@" >&2; exit 1; }

# --- Spinner -----------------------------------------------------------------
spinner_pid=""
spinner_msg=""

start_spinner() {
  spinner_msg="$1"
  local i=0
  (
    while true; do
      printf '\r%s %s %s' "${C_CYAN}${SPINNER_FRAMES[i]}${C_OFF}" "${spinner_msg}" "${C_DIM}"
      i=$(( (i + 1) % ${#SPINNER_FRAMES[@]} ))
      sleep 0.1
    done
  ) &
  spinner_pid=$!
  disown $spinner_pid 2>/dev/null || true
}

stop_spinner() {
  local status="${1:-ok}"  # ok, fail, warn
  local icon msg_color
  case "$status" in
    ok)    icon="$CHECK"; msg_color="$C_GREEN" ;;
    fail)  icon="$CROSS"; msg_color="$C_RED" ;;
    warn)  icon="$WARN_ICON"; msg_color="$C_YELLOW" ;;
    *)     icon="$INFO"; msg_color="$C_BLUE" ;;
  esac
  if [[ -n "$spinner_pid" ]]; then
    kill "$spinner_pid" 2>/dev/null || true
    wait "$spinner_pid" 2>/dev/null || true
    spinner_pid=""
  fi
  printf '\r%s %s %s\n' "${msg_color}${icon}${C_OFF}" "${spinner_msg}" "${C_OFF}"
  spinner_msg=""
}

# --- Manifest -----------------------------------------------------------------
manifest_init() {
  mkdir -p "$RUN_DIR" "$LOG_DIR"
  touch "$1"
}

manifest_add() {
  local file="$1" path="$2" meta="${3:-}"
  mkdir -p "$(dirname "$file")"
  local entry="$path"
  [[ -n "$meta" ]] && entry="$entry|$meta"
  grep -qxF "$path" "$file" 2>/dev/null || printf '%s\n' "$entry" >> "$file"
}

manifest_read() {
  [[ -f "$1" ]] || return 0
  grep -v '^\s*$' "$1" | sort -u
}

# --- Path Safety -------------------------------------------------------------
verify_within_root() {
  local path="$1"
  [[ "$path" = /* ]] || path="$ROOT_DIR/$path"
  case "$path" in
    "$ROOT_DIR"/*) return 0 ;;
    *) return 1 ;;
  esac
}

resolve_path() {
  local path="$1"
  [[ "$path" = /* ]] && printf '%s' "$path" || printf '%s/%s' "$ROOT_DIR" "$path"
}

# --- Port Checking -----------------------------------------------------------
port_in_use() {
  node -e '
    const net = require("net");
    const s = net.createServer();
    s.once("error", () => process.exit(0));
    s.once("listening", () => s.close(() => process.exit(1)));
    s.listen(Number(process.argv[1]), "127.0.0.1");
  ' "$1"
}

find_free_port() {
  local start_port="${1:-3000}"
  local max_port=$(( start_port + 100 > 65535 ? 65535 : start_port + 100 ))
  local port="$start_port"
  while port_in_use "$port"; do
    if (( port >= max_port )); then
      fail "No free port found between $start_port and $max_port"
    fi
    port=$((port + 1))
  done
  printf '%s' "$port"
}

# --- Health Check ------------------------------------------------------------
wait_health() {
  local url="$1" tries="${2:-60}" interval="${3:-1}"
  local i=0
  while (( i < tries )); do
    if curl -fsS "$url" >/dev/null 2>&1; then
      return 0
    fi
    sleep "$interval"
    ((i++))
  done
  return 1
}

# --- Help Header -------------------------------------------------------------
help_header() {
  local caller
  caller="$(basename "${BASH_SOURCE[1]:-$0}")"
  printf 'Uso: %s [opciones]\n' "$caller"
}

# --- Cross-platform helpers --------------------------------------------------
# macOS sed uses -i '' for in-place; Linux uses -i
_sed_inplace() {
  if sed --version >/dev/null 2>&1; then
    # GNU sed (Linux)
    sed -i "$@"
  else
    # BSD sed (macOS)
    sed -i '' "$@"
  fi
}

# Get absolute path cross-platform
_realpath() {
  if command -v realpath >/dev/null 2>&1; then
    realpath "$1"
  else
    # Fallback for macOS without realpath
    python3 -c "import os, sys; print(os.path.realpath(sys.argv[1]))" "$1"
  fi
}