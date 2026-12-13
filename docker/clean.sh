#!/usr/bin/env bash
# =============================================================================
# OmniStock - Docker Clean Script
# =============================================================================
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/../scripts/lib/common.sh"

# --- Defaults ----------------------------------------------------------------
YES=0
DRY=0
KEEP_ENV=0
VERBOSE=0
REMOVE_IMAGES=1  # --rmi local by default

# --- Usage -------------------------------------------------------------------
usage() {
  help_header
  cat <<'USO'
  --yes            No pedir confirmación
  --dry-run        Mostrar qué se eliminaría sin borrar nada
  --keep-env       Conservar el .env generado
  --keep-images    No eliminar imágenes locales (solo contenedores y volúmenes)
  --verbose        Salida detallada con timestamps (LOG_LEVEL=debug)
  -h, --help       Muestra esta ayuda
USO
}

# --- Parse Arguments ---------------------------------------------------------
while (($#)); do
  case "$1" in
    --yes) YES=1 ;;
    --dry-run) DRY=1 ;;
    --keep-env) KEEP_ENV=1 ;;
    --keep-images) REMOVE_IMAGES=0 ;;
    --verbose) VERBOSE=1; export LOG_LEVEL=debug ;;
    -h|--help) usage; exit 0 ;;
    *) fail "Opción desconocida: $1" ;;
  esac
  shift
done

# --- Setup -------------------------------------------------------------------
cd "$ROOT_DIR"
export LOG_FILE="$LOG_DIR/docker-clean-$(date +%s).log"
mkdir -p "$LOG_DIR"

log "Limpiando OmniStock (modo Docker)"
debug "ROOT_DIR=$ROOT_DIR YES=$YES DRY=$DRY KEEP_ENV=$KEEP_ENV REMOVE_IMAGES=$REMOVE_IMAGES"

export COMPOSE_PROJECT_NAME=omnistock
COMPOSE=(docker compose --env-file "$ROOT_DIR/.env" -f docker/docker-compose.yml)

# --- Dry Run -----------------------------------------------------------------
if (( DRY )); then
  local down_args=("down" "-v" "--remove-orphans")
  (( REMOVE_IMAGES )) && down_args+=("--rmi" "local")
  log "Simulación (--dry-run): ${COMPOSE[@]} ${down_args[*]}"
  [[ -f "$DOCKER_CREATED" ]] && log "Archivos del manifiesto: $(tr '\n' ' ' < "$DOCKER_CREATED")"
  exit 0
fi

# --- Confirmation ------------------------------------------------------------
if (( ! YES )); then
  printf 'Eliminar contenedores, volúmenes%s de omnistock? [y/N] ' "$(( REMOVE_IMAGES )) && echo " e imágenes locales" || echo "" )"
  read -r answer
  [[ "$answer" =~ ^[Yy]$ ]] || { log "Cancelado"; exit 0; }
fi

# --- Docker Down -------------------------------------------------------------
local down_args=("down" "-v" "--remove-orphans")
(( REMOVE_IMAGES )) && down_args+=("--rmi" "local")

start_spinner "Deteniendo y eliminando recursos de Docker"
"${COMPOSE[@]}" --profile prod --profile dev --profile debug "${down_args[@]}"
stop_spinner ok
ok "Recursos de Docker eliminados"

# --- Manifest Files ----------------------------------------------------------
if [[ -f "$DOCKER_CREATED" ]]; then
  mapfile -t RAW_ITEMS < <(manifest_read "$DOCKER_CREATED")
  ITEMS=()
  for entry in "${RAW_ITEMS[@]}"; do
    ITEMS+=("${entry%%|*}")
  done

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

  log "Archivos locales: $removed eliminados, $skipped omitidos"
fi

ok "Limpieza Docker completada"