#!/usr/bin/env bash
# Instala y pone en marcha Omnistock tras clonar el repositorio.
set -euo pipefail

echo "==> Instalando dependencias..."
npm ci

echo "==> Preparando variables de entorno..."
if [ ! -f .env ]; then
  cp .env.example .env
  echo "    .env creado desde .env.example (edita los valores si es necesario)"
else
  echo "    .env ya existe, se conserva"
fi

echo "==> Generando migraciones de Drizzle..."
npm run db:generate

echo "==> Aplicando migraciones a la base de datos..."
npm run db:migrate

echo "==> Sembrando datos demo (se ignora si falla)..."
npm run db:seed || true

echo "==> Listo. Inicia la app con:  npm run dev"
