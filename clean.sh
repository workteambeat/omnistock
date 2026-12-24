#!/usr/bin/env bash
# =============================================================================
# OmniStock - Limpieza unificada (local y Docker)
#
# Punto de entrada de limpieza. Sin flags, limpia AMBOS entornos (local y
# Docker). Usa --local o --docker para limitar el alcance.
#
#   ./clean.sh                 Menú interactivo
#   ./clean.sh --local         Solo limpieza local (node_modules, .next, .run, ...)
#   ./clean.sh --docker        Solo Docker (contenedores, volúmenes, imágenes)
#   ./clean.sh --all           Local + Docker (explícito)
#   ./clean.sh --dry-run       Muestra qué se eliminaría sin borrar nada
#   ./clean.sh --yes           Sin confirmación
#   ./clean.sh --keep-env      Conserva el .env generado
#   ./clean.sh --keep-images   Docker: no elimina imágenes locales
#   ./clean.sh --verbose       Log detallado
#
# Delega en scripts/clean.sh y docker/clean.sh (ver esos archivos para el
# detalle de qué se elimina en cada caso).
# ============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$ROOT_DIR/scripts/lib/common.sh"

DO_LOCAL=0
DO_DOCKER=0
EXPLICIT=0
COMMON=()
DOCKER_EXTRA=()

usage() {
  cat <<'USO'
Uso: ./clean.sh [alcance] [opciones]

Alcance (por defecto: menú interactivo):
  --local         Solo limpieza local (scripts/clean.sh)
  --docker        Solo limpieza Docker (docker/clean.sh)
  --all           Local + Docker

Opciones comunes:
  --yes           No pedir confirmación
  --dry-run       Mostrar qué se eliminaría sin borrar nada
  --keep-env      Conservar el .env generado
  --verbose       Log detallado (LOG_LEVEL=debug)

Solo Docker:
  --keep-images   No eliminar imágenes locales (solo contenedores y volúmenes)

Otros:
  -h, --help      Esta ayuda
USO
}

while (($#)); do
  case "$1" in
    --local)       DO_LOCAL=1; EXPLICIT=1 ;;
    --docker)      DO_DOCKER=1; EXPLICIT=1 ;;
    --all)         DO_LOCAL=1; DO_DOCKER=1; EXPLICIT=1 ;;
    --yes|--dry-run|--keep-env|--verbose) COMMON+=("$1") ;;
    --keep-images) DOCKER_EXTRA+=("$1") ;;
    -h|--help)     usage; exit 0 ;;
    *)             fail "Opción desconocida: $1 (usa --help)" ;;
  esac
  shift
done

# --- Menú interactivo si no se pasó alcance explícito y hay TTY --------------
if (( ! EXPLICIT )); then
  if [[ ! -t 0 ]]; then
    usage
    exit 2
  fi

  while true; do
    clear
    echo ""
    echo "  ╔══════════════════════════════════════════════════════════════╗"
    echo "  ║                   OmniStock — Limpieza                        ║"
    echo "  ╚══════════════════════════════════════════════════════════════╝"
    echo ""
    echo "  Alcance:"
    echo "     1) Local + Docker   (todo, por defecto)"
    echo "     2) Solo local       (node_modules, .next, .run, .env*)"
    echo "     3) Solo Docker      (contenedores, volúmenes, imágenes)"
    echo ""
    echo "  Opciones:"
    echo "     y) Toggle --yes          (sin confirmación)        [${YES:-off}]"
    echo "     d) Toggle --dry-run      (simular, no borrar)      [${DRY:-off}]"
    echo "     e) Toggle --keep-env     (conservar .env)          [${KEEP_ENV:-off}]"
    echo "     v) Toggle --verbose      (log detallado)           [${VERBOSE:-off}]"
    echo "     i) Toggle --keep-images  (Docker: conservar imágenes) [${KEEP_IMAGES:-off}]"
    echo ""
    echo "     g) Go / Ejecutar limpieza"
    echo "     0) Salir"
    echo ""

    read -r -p "  Opción [1-3, y, d, e, v, i, g, 0]: " choice

    case "$choice" in
      1) DO_LOCAL=1; DO_DOCKER=1; EXPLICIT=1 ;;
      2) DO_LOCAL=1; DO_DOCKER=0; EXPLICIT=1 ;;
      3) DO_LOCAL=0; DO_DOCKER=1; EXPLICIT=1 ;;
      y|Y) YES=$((1 - ${YES:-0})); continue ;;
      d|D) DRY=$((1 - ${DRY:-0})); continue ;;
      e|E) KEEP_ENV=$((1 - ${KEEP_ENV:-0})); continue ;;
      v|V) VERBOSE=$((1 - ${VERBOSE:-0})); continue ;;
      i|I) KEEP_IMAGES=$((1 - ${KEEP_IMAGES:-0})); continue ;;
      g|G) break ;;
      0|q|Q) echo "Saliendo."; exit 0 ;;
      *) warn "Opción inválida: $choice"; sleep 1; continue ;;
    esac

    # Confirmar antes de ejecutar
    echo ""
    read -r -p "  ¿Ejecutar limpieza ahora? [Y/n]: " go_now
    [[ "$go_now" =~ ^[Nn]$ ]] && continue
    break
  done
fi

# Construir arrays desde variables del menú
[[ "${YES:-0}" -eq 1 ]] && COMMON+=("--yes")
[[ "${DRY:-0}" -eq 1 ]] && COMMON+=("--dry-run")
[[ "${KEEP_ENV:-0}" -eq 1 ]] && COMMON+=("--keep-env")
[[ "${VERBOSE:-0}" -eq 1 ]] && COMMON+=("--verbose")
[[ "${KEEP_IMAGES:-0}" -eq 1 ]] && DOCKER_EXTRA+=("--keep-images")
[[ "${VERBOSE:-0}" -eq 1 ]] && export LOG_LEVEL=debug

cd "$ROOT_DIR"

FAILED=0

if (( DO_LOCAL )); then
  log "=== Limpieza local ==="
  if ! bash scripts/clean.sh ${COMMON[@]+"${COMMON[@]}"}; then
    warn "La limpieza local falló (código $?)"
    FAILED=1
  fi
fi

if (( DO_DOCKER )); then
  log "=== Limpieza Docker ==="
  if ! bash docker/clean.sh ${COMMON[@]+"${COMMON[@]}"} ${DOCKER_EXTRA[@]+"${DOCKER_EXTRA[@]}"}; then
    warn "La limpieza Docker falló (código $?)"
    FAILED=1
  fi
fi

if (( FAILED )); then
  fail "Limpieza completada con errores"
fi

ok "Limpieza completada"