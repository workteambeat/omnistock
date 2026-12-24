#!/usr/bin/env bash
# =============================================================================
# OmniStock - Local Development Start Script
# =============================================================================
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

# --- Defaults ----------------------------------------------------------------
SEED=0
DETACH=0
RESET_DB=0
PORT_ARG=""
VERBOSE=0
SKIP_DEPS=0
HEALTH_TIMEOUT=60
MODE=prod        # prod | dev
BUILD=auto       # auto | always | never

# --- Usage -------------------------------------------------------------------
usage() {
  help_header
  cat <<'USO'
  --dev            Modo desarrollo (npm run dev, hot reload). No compila.
  --build          Fuerza compilación de producción (npm run build) antes de arrancar
  --no-build       Omite la compilación aunque falte .next/BUILD_ID
  --seed           Carga datos demo después de migrar
  --port N         Puerto HTTP (por defecto 3000; si está ocupado se busca el siguiente libre)
  --detach         Arranca en segundo plano y guarda PID y logs en .run/
  --reset-db       Borra la base local antes de migrar
  --skip-deps      Omite la instalación de dependencias (npm ci/install)
  --verbose        Salida detallada con timestamps (LOG_LEVEL=debug)
  --health-timeout N  Segundos para esperar healthcheck (por defecto 60)
  -h, --help       Muestra esta ayuda

  Por defecto (sin --dev): modo producción local. Compila automáticamente si
  falta .next/BUILD_ID (usa --build para forzar o --no-build para omitir).
USO
}

# --- Parse Arguments ---------------------------------------------------------
while (($#)); do
  case "$1" in
    --dev) MODE=dev ;;
    --build) BUILD=always ;;
    --no-build) BUILD=never ;;
    --seed) SEED=1 ;;
    --detach) DETACH=1 ;;
    --reset-db) RESET_DB=1 ;;
    --skip-deps) SKIP_DEPS=1 ;;
    --verbose) VERBOSE=1; export LOG_LEVEL=debug ;;
    --health-timeout) shift; HEALTH_TIMEOUT="${1:-60}" ;;
    --port) shift; PORT_ARG="${1:-}" ;;
    -h|--help) usage; exit 0 ;;
    *) fail "Opción desconocida: $1" ;;
  esac
  shift
done

# --- Setup -------------------------------------------------------------------
cd "$ROOT_DIR"
export LOG_FILE="$LOG_DIR/start-$(date +%s).log"
mkdir -p "$LOG_DIR"

log "Iniciando OmniStock (modo local: $MODE)"
debug "ROOT_DIR=$ROOT_DIR"
debug "PORT_ARG=$PORT_ARG"
debug "MODE=$MODE BUILD=$BUILD SEED=$SEED DETACH=$DETACH RESET_DB=$RESET_DB SKIP_DEPS=$SKIP_DEPS"

# --- Prerequisites -----------------------------------------------------------
command -v node >/dev/null || fail "node no está instalado"
command -v npm >/dev/null || fail "npm no está instalado"

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
(( NODE_MAJOR >= 20 )) || fail "Se requiere node >= 20 (hay v$NODE_MAJOR)"
ok "Node.js v$(node -p 'process.versions.node') detectado"

# --- Port Resolution ---------------------------------------------------------
PORT="${PORT_ARG:-${PORT:-3000}}"
start_spinner "Buscando puerto libre desde $PORT"
PORT="$(find_free_port "$PORT")"
stop_spinner ok
ok "Puerto seleccionado: $PORT"

# --- Environment -------------------------------------------------------------
print_summary() {
  ok "URL: http://localhost:$PORT"
  if (( SEED )); then
    log "Usuario demo: ${ADMIN_EMAIL:-admin@omnistock.local} / (ver ADMIN_PASSWORD en .env)"
  fi
  log "Logs: $LOG_FILE"
}

manifest_init "$CREATED"

if [[ ! -f .env ]]; then
  start_spinner "Creando .env desde .env.example"
  cp .env.example .env
  SECRET="$(openssl rand -hex 32 2>/dev/null || node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
  PASSWORD="$(node -e 'console.log(require("crypto").randomBytes(9).toString("base64url"))')"
  _sed_inplace "s|^SESSION_SECRET=.*|SESSION_SECRET=$SECRET|; s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$PASSWORD|" .env
  manifest_add "$CREATED" ".env" "$(date -Iseconds)"
  stop_spinner ok
  ok "Creado .env con secretos aleatorios (registrado en el manifiesto)"
fi

# --- Dependencies ------------------------------------------------------------
if (( ! SKIP_DEPS )); then
  if [[ ! -d node_modules ]]; then
    start_spinner "Instalando dependencias con npm"
    if [[ -f package-lock.json ]]; then npm ci; else npm install; fi
    manifest_add "$CREATED" "node_modules" "$(date -Iseconds)"
    stop_spinner ok
    ok "Dependencias instaladas"
  else
    log "node_modules ya existe, omitiendo instalación (usa --skip-deps para forzar)"
  fi
else
  warn "Omitiendo instalación de dependencias (--skip-deps)"
fi

# --- Database ----------------------------------------------------------------
if (( RESET_DB )); then
  warn "Borrando base local .run/pgdata"
  rm -rf .run/pgdata
fi

start_spinner "Ejecutando migraciones de base de datos"
npm run db:migrate
manifest_add "$CREATED" ".run/pgdata" "$(date -Iseconds)"
stop_spinner ok
ok "Migraciones aplicadas"

if (( SEED )); then
  start_spinner "Sembrando datos demo"
  npm run db:seed
  stop_spinner ok
  ok "Datos demo cargados"
fi

# --- Build (modo producción) -------------------------------------------------
if [[ "$MODE" == "prod" ]]; then
  need_build=0
  case "$BUILD" in
    always) need_build=1 ;;
    never)  need_build=0 ;;
    auto)   [[ ! -f .next/BUILD_ID ]] && need_build=1 ;;
  esac
  if (( need_build )); then
    start_spinner "Compilando para producción (npm run build)"
    if npm run build; then
      stop_spinner ok
      ok "Build completado"
      manifest_add "$CREATED" ".next" "$(date -Iseconds)"
    else
      stop_spinner fail
      fail "La compilación falló; revisa la salida anterior"
    fi
  else
    log "Usando build existente (.next/BUILD_ID). Usa --build para recompilar."
  fi
fi

# --- Start Application -------------------------------------------------------
export PORT

if [[ "$MODE" == "dev" ]]; then
  RUN_CMD=(npm run dev)
else
  RUN_CMD=(npm run start)
fi

if (( DETACH )); then
  start_spinner "Iniciando aplicación en segundo plano ($MODE)"
  mkdir -p "$LOG_DIR"
  setsid nohup "${RUN_CMD[@]}" > "$LOG_DIR/app.log" 2>&1 &
  APP_PID=$!
  echo "$APP_PID" > "$RUN_DIR/app.pid"
  manifest_add "$CREATED" ".run/app.pid" "$(date -Iseconds)"
  manifest_add "$CREATED" ".run/logs" "$(date -Iseconds)"
  manifest_add "$CREATED" ".next" "$(date -Iseconds)"
  stop_spinner ok
  ok "App iniciada en segundo plano (PID $APP_PID)"

  start_spinner "Esperando healthcheck (timeout: ${HEALTH_TIMEOUT}s)"
  if wait_health "http://127.0.0.1:$PORT/health" "$HEALTH_TIMEOUT"; then
    stop_spinner ok
    ok "Healthcheck OK en http://localhost:$PORT/health"
  else
    stop_spinner fail
    warn "El healthcheck no respondió; revisa $LOG_DIR/app.log"
  fi

  print_summary
else
  manifest_add "$CREATED" ".next" "$(date -Iseconds)"
  ok "App en primer plano ($MODE). Ctrl+C para detener."
  print_summary
  exec "${RUN_CMD[@]}"
fi