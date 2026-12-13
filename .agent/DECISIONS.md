# Decisiones técnicas (ADR cortos)

## D-001 · 2026-11-29 · Ubicación del proyecto
**Contexto:** el plan estaba en `/home/victor/dev/PLAN_MAESTRO_INVENTARIO.md` y pedía un repo nuevo.
**Decisión:** crear `/home/victor/dev/omnistock/` y copiar el plan como `PLAN_MAESTRO.md`.
**Alternativas:** usar la raíz `/home/victor/dev` directamente.
**Consecuencias:** el plan original queda intacto como referencia.

## D-002 · 2026-11-29 · Alcance de la ejecución
**Contexto:** el plan completo describe ~140 tareas y 10 hitos.
**Decisión:** ejecutar MVP M0-M6.
**Alternativas:** plan completo M0-M9; solo Spec Kit.
**Consecuencias:** M7, M8 y QA avanzada se documentan como v2; se dejan ganchos (módulos `api/` y `skills/`, eventos de dominio, `org_id` en todas las tablas) para no rehacer.

## D-003 · 2026-11-29 · Spec Kit en este entorno
**Contexto:** `specify 0.16.0` usa `--integration` en vez de `--ai`; inicialmente solo había 4 skills `speckit-*` registradas globalmente.
**Decisión:** `specify init --here --integration opencode`. La init creó `.opencode/commands/speckit.{constitution,specify,clarify,plan,tasks,analyze,implement}.md`, por lo que los 6 comandos sí están disponibles en el proyecto.
**Alternativas:** instalar comandos globales adicionales.
**Consecuencias:** se sigue el flujo Spec Kit completo usando los comandos y templates del proyecto, con los textos de la Sección 9 como entrada.

## D-004 · 2026-11-29 · Base de datos (ADR preliminar, confirmar en Fase 4)
**Contexto:** el plan exige que el mismo código funcione sin Docker y con Docker (L376).
**Decisión:** PGlite (PostgreSQL embebido en proceso) en modo sin Docker y PostgreSQL real en Docker, ambos con Drizzle y el mismo esquema `pgTable` y las mismas migraciones SQL.
**Alternativas:** SQLite local + Postgres en Docker (esquemas distintos); Postgres en ambos (obliga a instalar servidor sin Docker).
**Consecuencias:** una sola capa de datos, un solo dialecto SQL y tests compartidos. PGlite se excluye del bundle cliente (`serverExternalPackages`).

## D-005 · 2026-11-29 · Manejo de estado
**Contexto:** STATE.md, CHECKPOINT.json, LOG.md y git log son cuatro fuentes de verdad (L186-194).
**Decisión:** actualizar los cuatro artefactos en cada tarea y validar `CHECKPOINT.json` contra `tasks.md` al cerrar cada hito.
**Alternativas:** un único archivo de estado.
**Consecuencias:** coste por tarea alto; se compensa con verificación por niveles (rápida por tarea, completa por hito).

## D-006 · 2026-11-30 · Catálogo consolidado y cierre de M2
**Contexto:** T029-T039 declaraban un archivo por entidad, pero el commit `553c2c6` implementó el catálogo en un único `src/modules/catalog/service.ts` y marcó las tareas como terminadas sin crear las rutas ni la UI.
**Decisión:** `src/modules/catalog/service.ts` es la capa canónica del catálogo; `tasks.md` apunta a ella. Se completan `POST /api/products`, `/api/products/[id]` (PATCH/DELETE), `/api/catalog/import` (preview y commit) y las páginas `/products` y `/products/[id]`.
**Alternativas:** crear módulos wrappers vacíos para satisfacer las rutas declaradas (descartado: código muerto).
**Consecuencias:** una sola capa de acceso a datos para catálogo; el gate M2 solo se marca cerrado tras verificar build, tests y navegación sin 404.

## D-007 · 2026-11-30 · Cierre QA, Docker y seguridad
- Contexto: verificación final del MVP y cierre M6.
- Decisión: el modo Docker carga `.env` con `--env-file`, aplica migraciones y seed dentro del contenedor `app`, y la imagen runtime incluye `src/` y `drizzle/` para que `tsx` pueda ejecutarlos. Se añadió límite de intentos al registro, además del existente en login. `npm audit --omit=dev` reporta avisos de Next.js/PostCSS cuya solución exige Next.js 16 (cambio mayor), diferidos a v2 (M9).
- Consecuencia: ambos modos de arranque quedaron verificados con login HTTP; no hay secretos versionados; la QA final (e2e y axe AA) pasa sin violaciones críticas o graves.
