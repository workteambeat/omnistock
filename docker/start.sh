#!/usr/bin/env bash
# =============================================================================
# OmniStock - Docker Start Script
# =============================================================================
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/../scripts/lib/common.sh"

# --- Defaults ----------------------------------------------------------------
SEED=0
LOGS=0
REBUILD=0
PORT_ARG=""
PROFILE=prod
VERBOSE=0
HEALTH_TIMEOUT=90

# --- Usage -------------------------------------------------------------------
usage() {
  help_header
  cat <<'USO'
  --seed            Cargar datos demo tras las migraciones
  --port N          Puerto HTTP (por defecto 3000)
  --logs            Mostrar logs en vez de iniciar en segundo plano
  --rebuild         Reconstruir imágenes sin caché
  --dev             Usar perfil dev con hot-reload
  --verbose         Salida detallada con timestamps (LOG_LEVEL=debug)
  --health-timeout N  Segundos para esperar healthcheck (por defecto 90)
  -h, --help        Muestra esta ayuda
USO
}

# --- Parse Arguments ---------------------------------------------------------
while (($#)); do
  case "$1" in
    --seed) SEED=1 ;;
    --logs) LOGS=1 ;;
    --rebuild) REBUILD=1 ;;
    --dev) PROFILE=dev ;;
    --verbose) VERBOSE=1; export LOG_LEVEL=debug ;;
    --health-timeout) shift; HEALTH_TIMEOUT="${1:-90}" ;;
    --port) shift; PORT_ARG="${1:-}" ;;
    -h|--help) usage; exit 0 ;;
    *) fail "Opción desconocida: $1" ;;
  esac
  shift
done

# --- Setup -------------------------------------------------------------------
cd "$ROOT_DIR"
export LOG_FILE="$LOG_DIR/docker-start-$(date +%s).log"
mkdir -p "$LOG_DIR"

log "Iniciando OmniStock (modo Docker)"
debug "ROOT_DIR=$ROOT_DIR PROFILE=$PROFILE SEED=$SEED LOGS=$LOGS REBUILD=$REBUILD"

# --- Prerequisites -----------------------------------------------------------
command -v docker >/dev/null || fail "Docker no está instalado"
docker info >/dev/null 2>&1 || fail "El daemon de Docker no está corriendo"
docker compose version >/dev/null 2>&1 || fail "Docker Compose no está disponible"
ok "Docker y Docker Compose disponibles"

# --- Port Resolution ---------------------------------------------------------
PORT="${PORT_ARG:-${PORT:-3000}}"
start_spinner "Verificando puerto $PORT"
if port_in_use "$PORT"; then
  stop_spinner warn
  warn "Puerto $PORT ocupado, buscando alternativa..."
  PORT="$(find_free_port "$PORT")"
  ok "Puerto alternativo: $PORT"
else
  stop_spinner ok
  ok "Puerto $PORT disponible"
fi

# --- Environment -------------------------------------------------------------
manifest_init "$DOCKER_CREATED"
if [[ ! -f .env ]]; then
  start_spinner "Creando .env desde .env.example"
  cp .env.example .env
  SECRET="$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
  _sed_inplace "s|^SESSION_SECRET=.*|SESSION_SECRET=$SECRET|" .env
  manifest_add "$DOCKER_CREATED" ".env" "$(date -Iseconds)"
  stop_spinner ok
  ok "Creado .env con SESSION_SECRET aleatorio"
fi

export PORT
export COMPOSE_PROJECT_NAME=omnistock
export COMPOSE_PROFILES="$PROFILE"
COMPOSE=(docker compose --env-file "$ROOT_DIR/.env" -f docker/docker-compose.yml)

# --- Build / Up --------------------------------------------------------------
if (( REBUILD )); then
  log "Reconstruyendo imágenes sin caché..."
  "${COMPOSE[@]}" build --no-cache
else
  log "Construyendo/levantando servicios..."
fi

if (( LOGS )); then
  "${COMPOSE[@]}" up --build
  exit 0
fi

start_spinner "Iniciando contenedores en segundo plano"
"${COMPOSE[@]}" up --build -d
manifest_add "$DOCKER_CREATED" ".run/docker-created.txt" "$(date -Iseconds)"
stop_spinner ok
ok "Contenedores iniciados"

# --- Health Check ------------------------------------------------------------
start_spinner "Esperando healthcheck (timeout: ${HEALTH_TIMEOUT}s)"
if wait_health "http://127.0.0.1:$PORT/health" "$HEALTH_TIMEOUT"; then
  stop_spinner ok
  ok "Healthcheck OK"
else
  stop_spinner fail
  warn "Healthcheck pendiente; usa --logs para diagnosticar"
fi

# --- Migrations --------------------------------------------------------------
start_spinner "Aplicando migraciones de base de datos"
if "${COMPOSE[@]}" exec -T app npm run db:migrate; then
  stop_spinner ok
  ok "Migraciones aplicadas"
else
  stop_spinner warn
  warn "No se pudieron aplicar las migraciones; revisa los logs"
fi

# --- Seed --------------------------------------------------------------------
if (( SEED )); then
  start_spinner "Sembrando datos demo"
  if "${COMPOSE[@]}" exec -T app npm run db:seed; then
    stop_spinner ok
    ok "Datos demo cargados"
  else
    stop_spinner warn
    warn "No se pudo sembrar; revisa los logs"
  fi
fi

# --- Summary -----------------------------------------------------------------
ok "URL: http://localhost:$PORT"
log "Estado: ${COMPOSE[@]} ps"
log "Logs: $0 --logs"
log "Limpiar: docker/clean.sh"