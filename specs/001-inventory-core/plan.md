# Implementation Plan: Inventario global para cualquier empresa (MVP)

**Feature Branch**: `001-inventory-core`
**Created**: 2026-11-29
**Spec**: [spec.md](./spec.md)
**Input**: PLAN_MAESTRO.md Sección 9.3, acotada a M0-M6.

## Technical Context

- **Lenguaje**: TypeScript estricto (`strict: true`), Node 24.
- **Framework**: Next.js 15 App Router, React 19, Tailwind CSS 4.
- **Datos**: Drizzle ORM sobre un único esquema PostgreSQL (`pgTable`) y un único conjunto de migraciones SQL.
- **Motor local (sin Docker)**: PGlite embebido, directorio `.run/pgdata`.
- **Motor Docker**: PostgreSQL 17 en contenedor. Mismo código, mismo esquema, misma SQL.
- **Validación**: Zod en servidor.
- **Autenticación**: sesiones opacas en BD + cookie `HttpOnly`/`SameSite=Lax`; contraseñas con scrypt + salt aleatorio.
- **Pruebas**: Vitest para reglas de stock y aislamiento; Playwright para flujos críticos.
- **Observabilidad**: logs estructurados mínimos y endpoint `/health`.

## Constitution Check

| Principio | Cumplimiento en el plan |
|---|---|
| I. Calidad verificable | Verificación por niveles: rápida por tarea, completa por hito |
| II. UX/Diseño | Tailwind, `color-scheme`, tokens `light-dark()`, tabla adaptable con `@container`, foco `:focus-visible` |
| III. Integridad de datos | Movimientos inmutables; stock derivado; transacciones; filtro `org_id` en cada consulta |
| IV. Seguridad | Validación Zod, scrypt, rate limiting, auditoría, secretos por `.env` |
| V. Operación reproducibile | 4 scripts con manifiestos en `.run/` |
| VI. Continuidad | `AGENTS.md` + `.agent/` actualizados por tarea |
| VII. Extensibilidad | Ganchos `api/` y `skills/`; implementación completa en v2 |
| VIII. Proceso | Flujo Spec Kit completo con comandos locales |
| IX. Alcance explícito | M0-M6; v2 documentado |
| X. Verificación por niveles | Aplicado en la secuencia de hitos |

## ADR-001: Base de datos única en dos modos

**Decisión**: PGlite en local y PostgreSQL en Docker, con Drizzle y el mismo esquema `pgTable`. Se descarta SQLite local porque obligaría a mantener dos esquemas y dos dialectos. Se descarta PostgreSQL local porque exigiría instalar un servidor. `serverExternalPackages` excluye PGlite del bundle del cliente. Las migraciones se generan una sola vez con `drizzle-kit` y se aplican con el migrador correspondiente a cada driver. **Verificación**: la misma suite de tests corre en ambos modos.

## ADR-002: Reglas de stock en una sola capa

**Decisión**: toda escritura de stock pasa por `src/modules/movements/service.ts`, que valida, ejecuta dentro de una transacción y escribe el movimiento más el saldo. Las rutas y los flujos (compras, ventas, transferencias, conteos) solo invocan esa capa. Esto hace testeable la regla de no negatividad y evita lógica duplicada.

## ADR-003: Autorización por organización

**Decisión**: `requireUser()` devuelve usuario + `orgId` desde la sesión; cada consulta de dominio recibe `orgId` y lo aplica en el `where`. Las rutas de API nunca aceptan `orgId` del cliente. Las pruebas de aislamiento crean dos organizaciones y verifican que no hay cruce.

## Project Structure

```
src/
├── app/                 # App Router: páginas, layouts y route handlers
├── components/          # Componentes UI compartidos (tabla, formularios, tema)
├── lib/
│   ├── auth/            # password, session, requireUser
│   ├── db/              # schema, client, migrate, seed
│   └── validation/      # esquemas Zod compartidos
└── modules/
    ├── auth/            # registro, login, onboarding
    ├── catalog/         # productos, variantes, categorías, campos, kits
    ├── warehouses/      # almacenes y ubicaciones
    ├── movements/       # servicio de stock, kardex, valoración
    ├── purchasing/      # proveedores y órdenes de compra
    ├── sales/           # clientes y órdenes de salida
    ├── transfers/       # transferencias entre almacenes
    ├── counts/          # conteos físicos y ajustes
    ├── alerts/          # alertas y reposición
    ├── reports/         # dashboard y exportaciones
    ├── api/             # gancho v2 (OpenAPI, webhooks, API keys)
    └── skills/          # gancho v2 (loader de skills de la app)
scripts/                 # start.sh, clean.sh, lib/common.sh
docker/                  # Dockerfile, compose, start.sh, clean.sh
specs/001-inventory-core/ # spec, plan, tasks, checklists
skills/                  # gancho v2
```

## Complexity Tracking

| Elemento | Por qué | Mitigación |
|---|---|---|
| PGlite + Postgres | Requisito de funcionar con y sin Docker | Un solo esquema y migraciones; tests compartidos |
| Kardex inmutable + stock derivado | Integridad contable | Service único y transaccional; tests de reglas |
| Multi-tenant | Aislamiento de datos de clientes | `orgId` obligatorio en cada consulta; tests de cruce |
| Conteo/movimientos concurrentes | Evitar stock negativo | Transacción + relectura del saldo dentro de ella |
| Skills de la app | Extensibilidad futura | Solo ganchos en el MVP; v2 |

## Verification Strategy

- **Por tarea**: `npm run typecheck`, `npm run lint`, test unitario afectado.
- **Por hito**: `npm run build`, `npm test`, flujo manual en navegador si hay UI, y comprobación de start/clean al cerrar M0 y M9.
- **Multi-tenant**: prueba automatizada con dos organizaciones en M1 y revalidada en M3.
