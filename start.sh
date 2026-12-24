#!/usr/bin/env bash
# =============================================================================
# OmniStock - Lanzador unificado
#
# Punto de entrada principal del proyecto. Ofrece menú interactivo (sin flags)
# o selección directa por flags:
#
#   ./start.sh                Menú interactivo
#   ./start.sh --dev          Desarrollo local (npm run dev, hot reload)
#   ./start.sh --prod         Producción local (build + npm run start)
#   ./start.sh --docker       Docker (build + up, perfil prod)
#   ./start.sh --docker-dev   Docker (perfil dev, hot reload en contenedor)
#   ./start.sh --help         Ayuda
#
# Flags que se pasan al script subyacente (scripts/start.sh o docker/start.sh):
#   --seed --port N --detach --verbose --health-timeout N
#   Solo local:  --reset-db --skip-deps --build --no-build
#   Solo docker: --logs --rebuild --profile NAME
#
# Limpieza: ./clean.sh  (local y/o Docker)
# Logs:     .run/logs/
# Limpiar:  ./clean.sh --help
# ============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$ROOT_DIR/scripts/lib/common.sh"

MODE=""
PASSTHRU=()

usage() {
  cat <<'USO'
Uso: ./start.sh [modo] [opciones]

Modos (elige uno):
  --dev           Desarrollo local: instala deps, migra y arranca `npm run dev`
  --prod          Producción local: compila (npm run build) y arranca `npm run start`
  --docker        Docker: build de la imagen y `docker compose up` (perfil prod)
  --docker-dev    Docker: perfil dev con hot reload en contenedor
  (sin modo)      Muestra el menú interactivo (solo en terminal)

Opciones comunes (se pasan al script subyacente):
  --seed            Carga datos demo tras migrar
  --port N          Puerto HTTP (por defecto 3000; si está ocupado se busca otro)
  --detach          Local: arranca en segundo plano (PID en .run/app.pid)
  --verbose         Log detallado (LOG_LEVEL=debug)
  --health-timeout N  Segundos de espera del healthcheck

Solo local (scripts/start.sh):
  --build           Fuerza recompilación en modo --prod
  --no-build        Omite compilar aunque falte .next/BUILD_ID
  --reset-db        Borra la base local (.run/pgdata) antes de migrar
  --skip-deps       Omite npm ci/install

Solo docker (docker/start.sh):
  --logs            Muestra logs en primer plano en vez de -d
  --rebuild         Reconstruye imágenes sin caché
  --profile NAME    Profile Docker Compose (prod, dev, debug, nginx, monitoring)

Otros:
  -h, --help        Esta ayuda

Ejemplos:
  ./start.sh --dev --seed
  ./start.sh --prod --port 8080
  ./start.sh --docker --seed
  ./start.sh --docker-dev --logs
  ./start.sh --docker --profile monitoring
USO
}

while (($#)); do
  case "$1" in
    --dev)        MODE=dev ;;
    --prod)       MODE=prod ;;
    --docker)     MODE=docker ;;
    --docker-dev) MODE=docker-dev ;;
    -h|--help)    usage; exit 0 ;;
    --seed|--detach|--verbose|--skip-deps|--reset-db|--build|--no-build|--logs|--rebuild)
                  PASSTHRU+=("$1") ;;
    --port|--health-timeout|--profile)
                  [[ $# -ge 2 ]] || fail "Falta valor para $1"
                  PASSTHRU+=("$1" "$2"); shift ;;
    *)            fail "Opción desconocida: $1 (usa --help)" ;;
  esac
  shift
done

# --- Menú interactivo si no se pasó modo y hay TTY ---------------------------
if [[ -z "$MODE" ]]; then
  if [[ ! -t 0 ]]; then
    usage
    exit 2
  fi

  while true; do
    clear
    echo ""
    echo "  ╔══════════════════════════════════════════════════════════════╗"
    echo "  ║                    OmniStock — Lanzador                       ║"
    echo "  ╚══════════════════════════════════════════════════════════════╝"
    echo ""
    echo "  Entorno:"
    echo "     1) Desarrollo local     (npm run dev, hot reload, PGlite)"
    echo "     2) Producción local     (npm run build + npm run start, PGlite)"
    echo "     3) Docker producción    (build + up, PostgreSQL, perfil prod)"
    echo "     4) Docker desarrollo    (perfil dev, hot reload, PostgreSQL)"
    echo ""
    echo "  Opciones comunes:"
    echo "     s) Toggle --seed           (cargar datos demo)        [${SEED:-off}]"
    echo "     p) Cambiar --port          (puerto HTTP)              [${PORT:-3000}]"
    echo "     t) Cambiar --health-timeout (segundos healthcheck)    [${HEALTH_TIMEOUT:-60}]"
    echo "     v) Toggle --verbose        (log detallado)            [${VERBOSE:-off}]"
    echo ""
    echo "  Opciones solo local (1 y 2):"
    echo "     d) Toggle --detach         (segundo plano)            [${DETACH:-off}]"
    echo "     r) Toggle --reset-db       (borrar BD local)          [${RESET_DB:-off}]"
    echo "     k) Toggle --skip-deps      (omitir npm install)       [${SKIP_DEPS:-off}]"
    echo "     b) Toggle --build          (forzar build prod local)  [${BUILD:-auto}]"
    echo ""
    echo "  Opciones solo Docker (3 y 4):"
    echo "     l) Toggle --logs           (logs en primer plano)     [${LOGS:-off}]"
    echo "     R) Toggle --rebuild        (rebuild sin caché)        [${REBUILD:-off}]"
    echo "     P) Cambiar --profile       (perfil compose)           [${PROFILE:-prod}]"
    echo ""
    echo "     g) Go / Arrancar"
    echo "     0) Salir"
    echo ""

    read -r -p "  Opción [1-4, s, p, t, v, d, r, k, b, l, R, P, g, 0]: " choice

    case "$choice" in
      1) MODE=dev ;;
      2) MODE=prod ;;
      3) MODE=docker ;;
      4) MODE=docker-dev ;;
      s|S) SEED=$((1 - ${SEED:-0})); continue ;;
      p|P)
        read -r -p "  Puerto [${PORT:-3000}]: " new_port
        PORT="${new_port:-${PORT:-3000}}"
        continue
        ;;
      t|T)
        read -r -p "  Health timeout (s) [${HEALTH_TIMEOUT:-60}]: " new_ht
        HEALTH_TIMEOUT="${new_ht:-${HEALTH_TIMEOUT:-60}}"
        continue
        ;;
      v|V) VERBOSE=$((1 - ${VERBOSE:-0})); continue ;;
      d|D)
        if [[ "${MODE:-}" == "dev" || "${MODE:-}" == "prod" || -z "${MODE:-}" ]]; then
          DETACH=$((1 - ${DETACH:-0}))
        else
          warn "Solo aplica en modo local (1 o 2)"; sleep 1
        fi
        continue
        ;;
      r|R)
        if [[ "${MODE:-}" == "dev" || "${MODE:-}" == "prod" || -z "${MODE:-}" ]]; then
          RESET_DB=$((1 - ${RESET_DB:-0}))
        else
          warn "Solo aplica en modo local (1 o 2)"; sleep 1
        fi
        continue
        ;;
      k|K)
        if [[ "${MODE:-}" == "dev" || "${MODE:-}" == "prod" || -z "${MODE:-}" ]]; then
          SKIP_DEPS=$((1 - ${SKIP_DEPS:-0}))
        else
          warn "Solo aplica en modo local (1 o 2)"; sleep 1
        fi
        continue
        ;;
      b|B)
        if [[ "${MODE:-}" == "prod" || -z "${MODE:-}" ]]; then
          BUILD=$((1 - ${BUILD:-0}))
        else
          warn "Solo aplica en modo producción local (2)"; sleep 1
        fi
        continue
        ;;
      l|L)
        if [[ "${MODE:-}" == "docker" || "${MODE:-}" == "docker-dev" || -z "${MODE:-}" ]]; then
          LOGS=$((1 - ${LOGS:-0}))
        else
          warn "Solo aplica en modo Docker (3 o 4)"; sleep 1
        fi
        continue
        ;;
      R)
        if [[ "${MODE:-}" == "docker" || "${MODE:-}" == "docker-dev" || -z "${MODE:-}" ]]; then
          REBUILD=$((1 - ${REBUILD:-0}))
        else
          warn "Solo aplica en modo Docker (3 o 4)"; sleep 1
        fi
        continue
        ;;
      P)
        if [[ "${MODE:-}" == "docker" || "${MODE:-}" == "docker-dev" || -z "${MODE:-}" ]]; then
          echo "     perfiles: prod, dev, debug, nginx, monitoring"
          read -r -p "  Perfil [${PROFILE:-prod}]: " new_profile
          PROFILE="${new_profile:-${PROFILE:-prod}}"
        else
          warn "Solo aplica en modo Docker (3 o 4)"; sleep 1
        fi
        continue
        ;;
      g|G)
        [[ -z "$MODE" ]] && { warn "Selecciona un modo (1-4)"; sleep 1; continue; }
        break
        ;;
      0|q|Q) echo "Saliendo."; exit 0 ;;
      *) warn "Opción inválida: $choice"; sleep 1; continue ;;
    esac

    # Si llegamos aquí, se seleccionó un modo (1-4), preguntar si ir directo o seguir configurando
    echo ""
    read -r -p "  ¿Arrancar ahora? [Y/n]: " go_now
    [[ "$go_now" =~ ^[Nn]$ ]] && continue
    break
  done
fi

# Construir PASSTHRU desde variables del menú interactivo
[[ "${SEED:-0}" -eq 1 ]] && PASSTHRU+=("--seed")
[[ -n "${PORT:-}" ]] && PASSTHRU+=("--port" "$PORT")
[[ -n "${HEALTH_TIMEOUT:-}" ]] && PASSTHRU+=("--health-timeout" "$HEALTH_TIMEOUT")
[[ "${DETACH:-0}" -eq 1 ]] && PASSTHRU+=("--detach")
[[ "${VERBOSE:-0}" -eq 1 ]] && PASSTHRU+=("--verbose")
[[ "${RESET_DB:-0}" -eq 1 ]] && PASSTHRU+=("--reset-db")
[[ "${SKIP_DEPS:-0}" -eq 1 ]] && PASSTHRU+=("--skip-deps")
[[ "${BUILD:-0}" -eq 1 ]] && PASSTHRU+=("--build")
[[ "${LOGS:-0}" -eq 1 ]] && PASSTHRU+=("--logs")
[[ "${REBUILD:-0}" -eq 1 ]] && PASSTHRU+=("--rebuild")
[[ -n "${PROFILE:-}" ]] && PASSTHRU+=("--profile" "$PROFILE")
[[ "${VERBOSE:-0}" -eq 1 ]] && export LOG_LEVEL=debug

cd "$ROOT_DIR"

# Separa flags por destino: los de Docker no aplican en local y viceversa
DOCKER_ONLY=(--logs --rebuild --profile)
LOCAL_ONLY=(--build --no-build --reset-db --skip-deps)

filter_passthru() {
  local keep_docker="$1"  # 1 = modo docker (descarta flags locales), 0 = local
  local out=() a
  for a in "${PASSTHRU[@]}"; do
    local drop=0
    if (( keep_docker )); then
      for x in "${LOCAL_ONLY[@]}"; do [[ "$a" == "$x" ]] && drop=1; done
    else
      for x in "${DOCKER_ONLY[@]}"; do [[ "$a" == "$x" ]] && drop=1; done
    fi
    (( drop == 0 )) && out+=("$a")
  done
  PASSTHRU=("${out[@]}")
}

case "$MODE" in
  dev)
    filter_passthru 0
    exec bash scripts/start.sh --dev ${PASSTHRU[@]+"${PASSTHRU[@]}"}
    ;;
  prod)
    filter_passthru 0
    # En modo prod local compilamos siempre salvo que se pase --no-build
    has_no_build=0
    for a in ${PASSTHRU[@]+"${PASSTHRU[@]}"}; do [[ "$a" == "--no-build" ]] && has_no_build=1; done
    if (( ! has_no_build )); then
      PASSTHRU+=("--build")
    fi
    exec bash scripts/start.sh ${PASSTHRU[@]+"${PASSTHRU[@]}"}
    ;;
  docker)
    filter_passthru 1
    exec bash docker/start.sh ${PASSTHRU[@]+"${PASSTHRU[@]}"}
    ;;
  docker-dev)
    filter_passthru 1
    exec bash docker/start.sh --dev ${PASSTHRU[@]+"${PASSTHRU[@]}"}
    ;;
esac