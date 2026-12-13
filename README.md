# OmniStock

Gestión de inventario multi-empresa (multi-tenant) con Next.js 15, React 19, Drizzle ORM, PostgreSQL y PGlite. Alcance actual: **MVP M0-M6** (catálogo, movimientos/kardex, compras, ventas, transferencias, conteos, auditoría, alertas, dashboard y reportes).

## Requisitos

- Node.js >= 20 (probado con 24), npm.
- Opcional: Docker 29+ y Docker Compose 2+ para el modo PostgreSQL.

## Inicio rápido (sin Docker, PGlite)

```bash
cp .env.example .env
node -e 'const fs=require("fs"),c=require("crypto");let s=fs.readFileSync(".env","utf8");s=s.replace(/^SESSION_SECRET=.*/m,"SESSION_SECRET="+c.randomBytes(32).toString("hex"));fs.writeFileSync(".env",s)'
npm install
./scripts/start.sh --seed --port 3000
```

Si el puerto indicado está ocupado, el script prueba automáticamente los siguientes hasta encontrar uno libre (máximo 100 puertos por encima del solicitado).

Abre <http://localhost:3000>. Usuario demo: `ADMIN_EMAIL` / `ADMIN_PASSWORD` de `.env` (por defecto `admin@omnistock.local` / `change-me`). El seed crea organización, almacenes, categorías, productos y movimientos de ejemplo.

Detener y limpiar:

```bash
./scripts/clean.sh --yes
```

## Inicio rápido (Docker, PostgreSQL)

```bash
cp .env.example .env
node -e 'const fs=require("fs"),c=require("crypto");let s=fs.readFileSync(".env","utf8");s=s.replace(/^SESSION_SECRET=.*/m,"SESSION_SECRET="+c.randomBytes(32).toString("hex"));fs.writeFileSync(".env",s)'
./docker/start.sh --seed --port 3000
```

El script construye la imagen, espera el healthcheck, aplica migraciones y ejecuta el seed dentro del contenedor `app`. La misma base de datos y esquema Drizzle se usan en ambos modos; solo cambia `DB_DRIVER` (`pglite` vs `postgres`).

Opciones útiles: `--dev` (hot-reload), `--logs` (primer plano), `--rebuild` (sin caché). Limpieza: `./docker/clean.sh --yes` (añade `--keep-env` para conservar `.env`).

## Variables de entorno

| Variable | Valor por defecto | Uso |
|---|---|---|
| `NODE_ENV` | `development` | Entorno de ejecución |
| `PORT` | `3000` | Puerto HTTP (los scripts permiten `--port`) |
| `DB_DRIVER` | `pglite` | `pglite` (embebido) o `postgres` (Docker) |
| `PGLITE_DATA_DIR` | `./.run/pgdata` | Directorio de datos locales |
| `DATABASE_URL` | `postgres://omnistock:omnistock@localhost:5432/omnistock` | Cadena PostgreSQL |
| `SESSION_SECRET` | — | Obligatoria; genera 32 bytes aleatorios |
| `ADMIN_EMAIL` | `admin@omnistock.local` | Usuario creado por `db:seed` |
| `ADMIN_PASSWORD` | `change-me` | Contraseña del usuario demo |

`.env` está ignorado por Git; en el repositorio solo existe `.env.example` con valores de ejemplo.

## Scripts npm

| Script | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo; usa el siguiente puerto libre si 3000 está ocupado |
| `npm run build` / `npm start` | Build y servidor de producción; puerto libre automático |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (Vitest, PGlite por test) |
| `npm run test:e2e` | Playwright: login, producto, movimiento y accesibilidad (claro/oscuro) |
| `npm run test:a11y` | axe: accesibilidad AA en páginas públicas y críticas |
| `npm run db:generate` | Genera migraciones Drizzle |
| `npm run db:migrate` | Aplica migraciones |
| `npm run db:seed` | Carga datos demo |

Los tests E2E arrancan automáticamente el servidor en el puerto `3100` si no existe `E2E_BASE_URL`. Requieren migraciones y seed previos (`./scripts/start.sh --seed --port 3100` y detener el servidor, o dejarlo corriendo para reutilizarlo).

## Interfaz

- `/`: landing pública con propuesta de valor, vista previa del panel, capacidades, flujo operativo y CTAs a registro/login.
- `/login` y `/register`: layout partido con panel de marca, formularios accesibles, validación visible, alternancia de contraseña y estados de carga/error.
- `src/components/ui/`: primitivas reutilizables (`Button`, `Field`, `Input`, `Select`, `Badge`, `Icon`, `Logo`, `PageHeader`).
- `src/components/auth-shell.tsx`: shell común de autenticación y onboarding.
- `src/app/globals.css`: tokens de diseño (claro/oscuro), tipografía, botones, formularios, tarjetas, tablas responsive, shell y landing.
- Shell autenticado con sidebar, navegación agrupada, estado activo, drawer móvil nativo (`<dialog>`) y usuario/sesión.
- El dashboard usa métricas, actividad de 7 días, movimientos recientes y accesos rápidos con el nuevo sistema visual.

## Arquitectura

- `src/modules/catalog/service.ts`: capa canónica de productos, variantes, categorías, marcas e importación CSV.
- `src/modules/movements/`: `service.ts` (kardex transaccional y reservas), `balances.ts` (saldos/disponible), `valuation.ts` (FEFO/FIFO).
- `src/modules/purchasing/`: socios (proveedores/clientes), órdenes de compra y recepciones.
- `src/modules/sales/`: órdenes de venta, reservas y despachos.
- `src/modules/transfers/`: transferencias entre almacenes.
- `src/modules/counts/`: sesiones de conteo y aprobación con ajustes.
- `src/modules/alerts/`: stock bajo/sin stock, reposición y vencimientos.
- `src/modules/reports/`: existencias, kardex y exportación CSV (UTF-8 con BOM).
- `src/modules/audit/`, `src/modules/organizations/`: auditoría y parámetros por organización.
- `src/app/api/`: rutas HTTP con sesión, `orgId` de sesión y control de roles.
- `src/app/(app)/`: UI accesible (dashboard, catálogo, kardex, compras, ventas, transferencias, conteos, alertas, reportes, auditoría y ajustes).
- `src/lib/db/schema.ts`: esquema Drizzle compartido; todas las tablas de negocio llevan `org_id`.

Ruta canónica de movimientos/kardex: `/movements`.

## Verificación y calidad

- Gate continuo: `npm run typecheck && npm run lint && npm test && npm run build`.
- E2E y accesibilidad: `npm run test:e2e` (3 tests; axe en claro y oscuro, páginas públicas y críticas).
- Seguridad: validación Zod en entradas, sesiones `HttpOnly`/`Secure`/`SameSite=lax`, límite de intentos en login y registro, aislamiento por `orgId`, sin secretos versionados.
- Nota: `npm audit --omit=dev` reporta avisos de Next.js/PostCSS cuya corrección requiere Next.js 16 (cambio mayor). Queda registrado para v2; no bloquea el MVP.

## Estado

Proyecto completado para el MVP M0-M6 (95/95 tareas). El detalle de ejecución, decisiones y bitácora vive en `.agent/` (`STATE.md`, `CHECKPOINT.json`, `DECISIONS.md`, `LOG.md`, `SKILLS_INDEX.md`). El plan original está en `PLAN_MAESTRO.md` y las tareas en `specs/001-inventory-core/tasks.md`.

## v2 (alcance explícitamente diferido)

- **M7:** escaneo QR/barras, etiquetas, API REST con OpenAPI, webhooks y API keys (gancho previsto: módulo `api/`).
- **M8:** sistema de Skills dentro de la app con tres skills de ejemplo y ejecución auditada (gancho previsto: módulo `skills/`).
- **M9 / QA avanzada:** rendimiento, pruebas de carga, auditoría de seguridad externa y actualización a Next.js 16.
- Se conservan los ganchos arquitectónicos previstos (módulos `api/` y `skills/`, eventos de dominio) y el aislamiento por `org_id` en todas las tablas.
