#!/usr/bin/env bash
# =============================================================================
# OmniStock - Local Development Clean Script
# =============================================================================
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

# --- Defaults ----------------------------------------------------------------
YES=0
DRY=0
KEEP_ENV=0
VERBOSE=0

# --- Usage -------------------------------------------------------------------
usage() {
  help_header
  cat <<'USO'
  --yes          No pedir confirmación
  --dry-run      Mostrar qué se eliminaría sin borrar nada
  --keep-env     Conservar el .env generado
  --verbose      Salida detallada con timestamps (LOG_LEVEL=debug)
  -h, --help     Muestra esta ayuda
USO
}

# --- Parse Arguments ---------------------------------------------------------
while (($#)); do
  case "$1" in
    --yes) YES=1 ;;
    --dry-run) DRY=1 ;;
    --keep-env) KEEP_ENV=1 ;;
    --verbose) VERBOSE=1; export LOG_LEVEL=debug ;;
    -h|--help) usage; exit 0 ;;
    *) fail "Opción desconocida: $1" ;;
  esac
  shift
done

# --- Setup -------------------------------------------------------------------
cd "$ROOT_DIR"
export LOG_FILE="$LOG_DIR/clean-$(date +%s).log"
mkdir -p "$LOG_DIR"

log "Limpiando OmniStock (modo local)"
debug "ROOT_DIR=$ROOT_DIR"
debug "YES=$YES DRY=$DRY KEEP_ENV=$KEEP_ENV"

# --- Check Manifest ----------------------------------------------------------
if [[ ! -f "$CREATED" ]]; then
  warn "No hay manifiesto ($CREATED); nada que limpiar"
  exit 0
fi

mapfile -t RAW_ITEMS < <(manifest_read "$CREATED")
ITEMS=()
for entry in "${RAW_ITEMS[@]}"; do
  # Strip metadata after |
  ITEMS+=("${entry%%|*}")
done

if (( ${#ITEMS[@]} == 0 )); then
  log "Manifiesto vacío; nada que limpiar"
  exit 0
fi

log "Artefactos registrados en el manifiesto: ${#ITEMS[@]}"
for item in "${ITEMS[@]}"; do
  debug "  - $item"
done

# --- Stop Running Process ----------------------------------------------------
if [[ -f "$RUN_DIR/app.pid" ]]; then
  PID="$(cat "$RUN_DIR/app.pid")"
  CMD="$(ps -p "$PID" -o command= 2>/dev/null || true)"
  if [[ "$CMD" == *"next"* || "$CMD" == *"npm"* ]]; then
    log "Deteniendo proceso $PID ($CMD)"
    if (( ! DRY )); then
      # Kill process group to catch child processes
      kill -- "-$PID" 2>/dev/null || { pkill -P "$PID" 2>/dev/null || true; kill "$PID" 2>/dev/null || true; }
      ok "Detenido grupo de procesos $PID"
    else
      log "[dry-run] Se detendría el PID $PID"
    fi
  else
    warn "PID $PID no pertenece a la app ($CMD); no se detiene"
  fi
fi

# --- Dry Run -----------------------------------------------------------------
if (( DRY )); then
  log "Simulación (--dry-run): se eliminarían:"
  for item in "${ITEMS[@]}"; do
    printf '  %s\n' "$item"
  done
  exit 0
fi

# --- Confirmation ------------------------------------------------------------
if (( ! YES )); then
  printf 'Eliminar %d artefactos creados por scripts/start.sh? [y/N] ' "${#ITEMS[@]}"
  read -r answer
  [[ "$answer" =~ ^[Yy]$ ]] || { log "Cancelado"; exit 0; }
fi

# --- Remove Items ------------------------------------------------------------
removed=0
skipped=0
for item in "${ITEMS[@]}"; do
  verify_within_root "$item" || { warn "Fuera del proyecto, se omite: $item"; ((skipped++)); continue; }
  if (( KEEP_ENV )) && [[ "$item" == ".env" ]]; then
    log "Conservando .env (--keep-env)"
    ((skipped++))
    continue
  fi
  local_target="$(resolve_path "$item")"
  if [[ -e "$local_target" || -L "$local_target" ]]; then
    rm -rf -- "$local_target"
    ok "Eliminado $item"
    ((removed++))
  else
    debug "Ya no existe: $item"
  fi
done

# --- Cleanup Manifests -------------------------------------------------------
rm -f "$CREATED" "$DOCKER_CREATED"
rm -rf "$RUN_DIR"

ok "Limpieza completada: $removed eliminados, $skipped omitidos"