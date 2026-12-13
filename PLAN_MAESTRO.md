# PLAN MAESTRO: App Web de Inventario Global (para cualquier empresa)

> **Cómo usar este archivo:** este archivo está en la raíz del proyecto como `PLAN_MAESTRO.md` y dile a tu agente:
> *"Lee `PLAN_MAESTRO.md` completo y ejecútalo desde la Sección 3. Usa mis skills instaladas y Spec Kit. No te saltes ninguna regla."*
> Este documento es a la vez **prompt, especificación y contrato de trabajo**.

---

## 0. Rol y misión del agente

Eres un ingeniero de software senior full-stack y diseñador de producto. Tu misión es construir una **aplicación web completa de gestión de inventario**, usable por **cualquier empresa** (comercio, manufactura, farmacia, restaurantes, logística, servicios, etc.), con diseño moderno, lista para correr con y sin Docker, y con un sistema de control que permita que **cualquier otro agente retome el proyecto sin perderse**.

**Reglas de oro (innegociables):**

1. El estado del proyecto vive **en archivos**, nunca en tu memoria.
2. Una tarea a la vez; cada tarea se verifica antes de darla por terminada.
3. Usa **Spec Kit** para el flujo (constitution → specify → clarify → plan → tasks → implement).
4. Usa las **skills instaladas en esta PC** (ver Sección 2) cada vez que apliquen.
5. Usa **Tailwind CSS** para todo el estilo y un **diseño moderno, limpio y responsive**.
6. Cada `start.sh` tiene su `clean.sh` que elimina **solo** lo que ese start creó.
7. Nada de secretos reales en el repo; todo por `.env`.
8. Si algo es ambiguo, regístralo en `DECISIONS.md`, elige la opción más razonable y sigue (pregunta solo si bloquea).

---

## 1. Descripción del producto

**Nombre de trabajo:** `OmniStock` (renombrable).

**Propuesta:** un sistema de inventario configurable que una empresa pueda adoptar sin código: define sus productos, almacenes, categorías y campos personalizados, y controla existencias, movimientos, compras, ventas/salidas, conteos y reportes.

### 1.1 Alcance funcional (MVP completo)

**A. Organización y acceso (multi-empresa / multi-tenant)**
- Registro de organización, onboarding guiado (nombre, moneda, zona horaria, idioma, tipo de negocio).
- Usuarios, **roles y permisos** (Propietario, Admin, Gerente de almacén, Operador, Solo lectura) y permisos granulares por módulo.
- Autenticación segura (email + contraseña con hash fuerte, sesiones, recuperación; preparado para SSO/OAuth).
- **Auditoría**: quién hizo qué, cuándo y valores antes/después.

**B. Catálogo de productos**
- Productos con SKU, nombre, descripción, categoría, marca, unidad de medida, imágenes, código de barras/QR, costo, precio, impuestos.
- **Variantes** (talla, color, etc.), **kits/combos** y **unidades con conversión** (caja = 12 unidades).
- **Campos personalizados** por organización (texto, número, fecha, lista, sí/no) para adaptarse a cualquier industria.
- Seguimiento opcional por **lote**, **número de serie** y **fecha de vencimiento** (FEFO/FIFO).
- Estados: activo, inactivo, descontinuado.

**C. Almacenes y ubicaciones**
- Múltiples almacenes/sucursales, con ubicaciones internas (zona > pasillo > estante > bin).
- Stock por producto/variante/lote/ubicación.

**D. Movimientos de inventario (corazón del sistema)**
- Entradas (compra, devolución de cliente, producción, ajuste +).
- Salidas (venta, consumo, merma, devolución a proveedor, ajuste −).
- **Transferencias entre almacenes** con estados (borrador → en tránsito → recibida).
- **Kardex** inmutable por producto (libro de movimientos; el stock siempre es derivable de él).
- Valoración de inventario: **costo promedio ponderado** (configurable a FIFO).
- Stock **reservado** vs **disponible**.

**E. Compras y ventas ligeras**
- Proveedores y clientes (CRUD simple).
- Órdenes de compra (borrador, enviada, recibida parcial/total, cancelada) con recepción que genera movimientos.
- Órdenes de salida/venta simples con reserva y despacho.

**F. Conteos y ajustes**
- Conteo físico / inventario cíclico: crear sesión, contar (también desde móvil), comparar con sistema, aprobar ajustes con motivo.

**G. Alertas y reposición**
- Stock mínimo/máximo y punto de reorden por producto y almacén.
- Alertas: bajo stock, sin stock, próximos a vencer, vencidos, movimientos inusuales.
- Sugerencia de reposición (cantidad a pedir).

**H. Reportes y dashboard**
- Dashboard: valor total del inventario, SKUs activos, bajo stock, movimientos recientes, rotación, top productos, gráficos de tendencia.
- Reportes: existencias por almacén, kardex, valoración, rotación (ABC), vencimientos, mermas, compras/ventas por periodo.
- **Exportar** CSV/XLSX/PDF; **importar** productos y stock inicial por CSV con validación y vista previa.

**I. Productividad**
- Búsqueda global (Ctrl/Cmd+K), filtros guardados, acciones masivas.
- Escaneo de códigos de barras/QR (cámara del navegador) y generación/impresión de etiquetas.
- Notificaciones en la app (y email opcional).
- Multi-idioma (ES/EN mínimo) y multi-moneda; modo claro/oscuro.

**J. Integraciones**
- **API REST** documentada (OpenAPI) con API keys por organización y **webhooks** (stock bajo, movimiento creado).

**K. Skills dentro de la app** (ver Sección 6).

### 1.2 Requisitos no funcionales
- **Rendimiento:** listas paginadas del lado servidor, índices en BD, carga inicial < 2 s en dev razonable.
- **Seguridad:** validación de entrada en servidor, protección CSRF/XSS, rate limiting en login y API, aislamiento estricto por organización (toda consulta filtra por `org_id`), contraseñas con argon2/bcrypt, cabeceras seguras.
- **Integridad:** operaciones de stock en **transacciones**; stock nunca negativo salvo que la empresa lo permita por configuración.
- **Accesibilidad:** WCAG AA (contraste, foco, teclado, etiquetas ARIA).
- **Responsive:** móvil primero para conteo/escaneo; escritorio para administración.
- **Calidad:** TypeScript estricto, lint, formato, tests unitarios en reglas de stock y tests e2e de flujos críticos.
- **Observabilidad:** logs estructurados, endpoint `/health`.

---

## 2. Herramientas y skills a usar (de esta PC)

Antes de empezar, el agente debe **descubrir** qué hay instalado y registrarlo en `.agent/STATE.md`:

1. Listar skills disponibles (carpetas de skills del agente, p. ej. `~/.claude/skills`, `.claude/skills`, o la ruta que use el agente) y anotar nombre y propósito de cada una.
2. Verificar **Spec Kit** (`specify --help` o comandos `/speckit.*`). Si no está, usar la ruta de instalación indicada en su documentación y registrarlo.
3. Verificar `node`, `npm`/`pnpm`, `git`, `docker` y `docker compose`.

**Tabla de uso de skills (rellénala con las skills reales encontradas):**

| Situación | Skill a usar |
|---|---|
| Diseñar o rehacer cualquier pantalla/componente UI | `web-design-engineer` + `modern-web-guidance` (obligatoria para HTML/CSS/JS) |
| Crear documentos de apoyo (manual, PDF) | `document-processing-category-pointer` |
| Crear plantillas XLSX de importación | `spreadsheet-processing-category-pointer` |
| Crear/mejorar skills de la app | `skill-authoring-category-pointer` |

**Nota de entorno (verificado 2026-11-29):** `specify 0.16.0` expone integración `opencode`, pero solo están registradas las skills `speckit-specify`, `speckit-plan`, `speckit-tasks`, `speckit-implement`. No hay `/speckit.constitution`, `/speckit.clarify` ni `/speckit.analyze`: escribir la constitución manualmente desde la Sección 9.1, resolver ambigüedades en `DECISIONS.md` y hacer el análisis de consistencia de forma manual.

**Alcance de esta ejecución:** MVP M0-M6. Quedan diferidos a v2 M7 (escaneo, API REST/OpenAPI/webhooks/API keys), M8 (loader de skills de la app) y la QA avanzada de M9, dejando ganchos arquitectónicos (módulos `api/` y `skills/`, eventos de dominio, `org_id` en todas las tablas).

Regla: **si existe una skill aplicable, léela antes de actuar y sigue sus instrucciones.** Anota en `LOG.md` qué skill usaste y en qué tarea.

---

## 3. Flujo de ejecución (fases)

Actualiza `STATE.md` y `CHECKPOINT.json` al terminar **cada** fase y **cada** tarea.

### Fase 0: Bootstrap
1. Inicializar repo git, `.gitignore`, `README.md` básico.
2. Crear la estructura de la Sección 4.
3. Crear `AGENTS.md` y la carpeta `.agent/` con las plantillas de la Sección 5.
4. Descubrir herramientas y skills (Sección 2) y registrarlas.
5. Inicializar Spec Kit si no está inicializado (`specify init --here --integration opencode` en CLI 0.16+).
6. Commit: `T000: bootstrap`.

### Fase 1: Constitution (`/speckit.constitution`)
Usar el texto de la Sección 9.1.

### Fase 2: Specify (`/speckit.specify`)
Usar el texto de la Sección 9.2 (qué y por qué, **sin tecnología**).

### Fase 3: Clarify (`/speckit.clarify`)
Resolver ambigüedades; las respuestas por defecto razonables van a `DECISIONS.md`.

### Fase 4: Plan (`/speckit.plan`)
Usar el texto de la Sección 9.3 (stack, arquitectura, Docker, scripts, skills).

### Fase 5: Tasks (`/speckit.tasks`)
Generar tareas **atómicas** (≤ 1-2 h de trabajo cada una), numeradas `T001...`, con dependencias y marca `[P]` si son paralelizables. Orden sugerido de hitos (Sección 8).

### Fase 6: Analyze (`/speckit.analyze`, si existe)
Revisar consistencia entre spec, plan y tasks; corregir.

### Fase 7: Implement (`/speckit.implement`)
Ejecutar tareas de una en una siguiendo el **Protocolo de tarea** (Sección 5.3).

### Fase 8: QA y cierre
Ejecutar la **Definición de Hecho** (Sección 10) completa, actualizar README y dejar `STATE.md` en "Completado".

---

## 4. Estructura del repositorio

```
omnistock/
├── AGENTS.md                  # Punto de entrada obligatorio para cualquier agente
├── PLAN_MAESTRO.md            # Este documento
├── README.md                  # Uso humano: qué es, cómo correr, cómo limpiar
├── .env.example               # Variables documentadas (sin secretos)
├── .gitignore
├── .agent/
│   ├── STATE.md               # Estado actual (se sobrescribe)
│   ├── LOG.md                 # Bitácora cronológica (solo se agrega)
│   ├── DECISIONS.md           # Decisiones técnicas (ADR cortos)
│   ├── CHECKPOINT.json        # Estado legible por máquina
│   └── SKILLS_INDEX.md        # Skills de la PC detectadas y cuándo usarlas
├── .specify/                  # Spec Kit (constitution, plantillas)
├── specs/                     # spec.md, plan.md, tasks.md por feature
├── skills/                    # Skills DE LA APP (Sección 6)
│   └── _examples/
├── src/ (o app/)              # Código fuente
├── prisma|drizzle/            # Esquema y migraciones
├── tests/
├── docs/                      # OpenAPI, diagramas, manual
├── scripts/
│   ├── start.sh               # Arranque SIN Docker (desarrollo)
│   ├── clean.sh               # Limpia lo que scripts/start.sh creó
│   └── lib/common.sh          # Funciones compartidas (log, manifest, checks)
├── docker/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   ├── start.sh               # Arranque CON Docker
│   └── clean.sh               # Limpia lo que docker/start.sh creó
└── .run/                      # Runtime local (ignorado por git)
    ├── created.txt            # Manifiesto de lo creado por scripts/start.sh
    ├── docker-created.txt     # Manifiesto de lo creado por docker/start.sh
    ├── app.pid
    └── logs/
```

---

## 5. Sistema de control de estado (para que cualquier agente retome sin perderse)

**Principio:** si el proceso se detiene en cualquier punto, un agente nuevo debe poder continuar leyendo solo estos archivos y `git log`.

### 5.1 `AGENTS.md` (contenido obligatorio)

```markdown
# AGENTS.md: Léeme primero

## Al iniciar cualquier sesión (en este orden)
1. Lee `.agent/STATE.md` (dónde estamos y cuál es el siguiente paso exacto).
2. Lee `.agent/CHECKPOINT.json`.
3. Lee las últimas 30 líneas de `.agent/LOG.md` y `git log --oneline -15`.
4. Lee `.specify/memory/constitution.md` y el `specs/<feature>/tasks.md` activo.
5. Lee `.agent/SKILLS_INDEX.md` y usa las skills que apliquen.
6. Ejecuta `git status`: si hay cambios sin commit, revisa si pertenecen a la tarea en curso y termínala o revierte con criterio, y regístralo.

## Reglas
- Una tarea a la vez. Marca `[x]` en tasks.md solo tras verificarla.
- Tras cada tarea: actualiza STATE.md, agrega línea a LOG.md, actualiza CHECKPOINT.json y haz commit `Txxx: descripción`.
- Antes de detenerte o si el contexto se agota: escribe el "Siguiente paso exacto" en STATE.md.
- Nunca borres historia de LOG.md. Nunca inventes que algo funciona: verifícalo.
- Decisiones nuevas → DECISIONS.md.
- Lo que cree un start.sh debe quedar en su manifiesto para que su clean.sh lo elimine.
```

### 5.2 Plantillas de `.agent/`

**`STATE.md`** (sobrescribir en cada actualización):

```markdown
# Estado del proyecto
**Última actualización:** <ISO fecha/hora> · **Por:** <agente/sesión>

## Resumen
<2-3 líneas de qué es la app>

## Fase actual
<bootstrap | constitution | specify | clarify | plan | tasks | implement | qa | completado>

## Progreso
- Hitos completados: M1 ✅, M2 ✅, M3 ⏳ ...
- Tareas: <hechas>/<totales>

## En progreso
- Tarea: Txxx: <título>
- Archivos tocados: <lista>
- Qué falta para terminarla: <detalle>

## SIGUIENTE PASO EXACTO
<instrucción concreta que cualquier agente pueda ejecutar ya>

## Bloqueos / problemas conocidos
- <ninguno | lista>

## Cómo correr
- Sin Docker: `./scripts/start.sh`  ·  Limpiar: `./scripts/clean.sh`
- Con Docker: `./docker/start.sh`  ·  Limpiar: `./docker/clean.sh`
- Tests: `<comando>`  ·  Lint/Build: `<comando>`

## Verificación
- Último build OK: <fecha/commit>  ·  Último test OK: <fecha/commit>

## Herramientas detectadas
- Skills PC: <lista>  ·  Spec Kit: <versión/comandos>  ·  node/docker: <versiones>
```

**`LOG.md`** (solo agregar al final): `YYYY-MM-DD HH:MM | Txxx | <acción> | <resultado> | skill: <usada|ninguna> | commit: <hash>`

**`DECISIONS.md`**: por decisión → `ID · Fecha · Contexto · Decisión · Alternativas · Consecuencias`.

**`CHECKPOINT.json`**:
```json
{
  "phase": "implement",
  "milestone": "M3",
  "feature": "001-inventory-core",
  "current_task": "T027",
  "tasks_done": 26,
  "tasks_total": 140,
  "last_commit": "abc1234",
  "last_verified": { "build": true, "tests": true, "at": "2026-01-01T12:00:00Z" },
  "next_step": "Implementar endpoint POST /api/movements con transacción",
  "updated": "2026-01-01T12:00:00Z"
}
```

### 5.3 Protocolo de tarea (obligatorio)
1. Leer la tarea y sus criterios. Marcarla "en progreso" en `STATE.md`.
2. Consultar la skill aplicable (UI → diseño frontend).
3. Implementar (cambios pequeños y enfocados).
4. Verificar: lint + typecheck + tests relevantes + ejecución manual si es UI/flujo.
5. Marcar `[x]` en `tasks.md`.
6. Actualizar `STATE.md`, `CHECKPOINT.json`, agregar a `LOG.md`.
7. Commit `Txxx: ...`.
8. Escribir el **siguiente paso exacto** en `STATE.md`.

### 5.4 Recuperación tras interrupción
Si `CHECKPOINT.json` indica una tarea en curso pero la tarea no está marcada `[x]`: revisar `git diff`, completar o revertir, verificar y registrar en `LOG.md` "retomada tras interrupción".

---

## 6. Sistema de Skills dentro de la app

La app debe poder **cargar skills** (paquetes de conocimiento/automatización) al estilo de `SKILL.md`, para extender su comportamiento sin recompilar.

### 6.1 Formato
```
skills/<nombre-skill>/
├── SKILL.md          # Frontmatter + instrucciones
├── scripts/          # Opcional: código ejecutable permitido
└── resources/        # Opcional: plantillas, datos
```
`SKILL.md`:
```markdown
---
name: reposicion-automatica
description: Sugiere pedidos de compra cuando el stock cae bajo el punto de reorden.
version: 1.0.0
triggers: [stock.low, schedule.daily]
permissions: [products.read, purchase_orders.create]
enabled: true
---
# Instrucciones
<qué hace, cuándo y cómo, pasos, ejemplos>
```

### 6.2 Requisitos del loader
- Escanear `skills/` al iniciar y bajo demanda; validar frontmatter (esquema estricto) y mostrar errores claros.
- Registro en BD (nombre, versión, estado, permisos) por organización.
- **UI de gestión** `/settings/skills`: listar, activar/desactivar, ver detalle y logs de ejecución.
- **Ejecución segura:** permisos explícitos, sandbox/timeout, sin acceso a secretos, todo auditado.
- **Disparadores:** eventos del sistema (movimiento, stock bajo, vencimiento), programados (cron) y manuales.
- **API:** `GET /api/skills`, `POST /api/skills/:id/run`.
- Incluir 3 skills de ejemplo funcionando: *reposición automática*, *alerta de vencimientos*, *resumen diario por email*.
- Pensar la integración opcional con un agente de IA (interfaz `SkillRuntime` desacoplada), sin hacerla obligatoria.

---

## 7. Scripts de arranque y limpieza

**Requisitos comunes a los 4 scripts:** `#!/usr/bin/env bash`, `set -euo pipefail`, idempotentes, mensajes claros con colores, `chmod +x`, ayuda con `-h/--help`, compatibles con Linux/macOS (y notas para WSL en Windows), y que **nunca** borren nada fuera del proyecto.

### 7.1 `scripts/start.sh` (sin Docker, desarrollo)
1. Verifica `node` (versión mínima), gestor de paquetes y puertos libres (avisa y propone otro si está ocupado).
2. Si falta `.env`, lo crea desde `.env.example` generando secretos aleatorios; **lo registra en `.run/created.txt`**.
3. Instala dependencias si no existen (registra `node_modules`).
4. Prepara la BD local (ver ADR sobre BD abajo): migraciones + **seed** de datos demo opcional (`--seed`).
5. Arranca el dev server en segundo plano o primer plano (`--detach`), guarda PID en `.run/app.pid` y logs en `.run/logs/`.
6. Espera healthcheck `/health` y muestra URL, credenciales demo y siguiente paso.
7. Flags: `--seed`, `--port N`, `--detach`, `--reset-db`.
8. Cada artefacto creado (archivo, carpeta, BD local, PID) se anota **línea por línea** en `.run/created.txt`.

### 7.2 `scripts/clean.sh`
- Detiene el proceso por PID (con verificación de que es el nuestro).
- Lee `.run/created.txt` y elimina **solo** lo listado (node_modules, `.env` generado, BD local, logs, PID, `.next`/`dist`, etc.).
- Pide confirmación (`--yes` la omite), soporta `--dry-run` y `--keep-env`.
- Al final borra el manifiesto y `.run/`.

### 7.3 `docker/start.sh`
1. Verifica Docker y Compose; avisa si el daemon no corre.
2. Crea `.env` si falta (registrado en `.run/docker-created.txt`).
3. `docker compose -f docker/docker-compose.yml up --build -d`.
4. Espera healthchecks (app + base de datos), corre migraciones y seed opcional.
5. Muestra URL, estado de contenedores y comandos útiles (logs, stop).
6. Flags: `--seed`, `--port N`, `--logs`, `--rebuild`.

### 7.4 `docker/clean.sh`
- `docker compose down -v --rmi local --remove-orphans` solo para **este** proyecto (usar `COMPOSE_PROJECT_NAME` fijo).
- Elimina volúmenes, redes e imágenes locales del proyecto y los archivos listados en `.run/docker-created.txt`.
- Confirmación, `--yes`, `--dry-run`.

### 7.5 Docker
- **Dockerfile multi-stage** (deps → build → runtime mínimo), usuario no-root, healthcheck, `.dockerignore`.
- **docker-compose:** servicios `app`, `db` (PostgreSQL) y opcional `mailpit` (correo de pruebas); volúmenes nombrados; variables desde `.env`; modo dev con hot-reload (perfil `dev`) y modo prod (perfil `prod`).

### 7.6 ADR de base de datos (decidir en `/speckit.plan` y registrar)
Recomendación: **PostgreSQL en Docker** y **SQLite en modo sin Docker** para que `start.sh` funcione sin instalar nada, usando un ORM que soporte ambos (p. ej. Drizzle) o PostgreSQL en ambos si el agente justifica que es viable (p. ej. PGlite embebido). El agente debe elegir, documentar y garantizar que el **mismo código** funcione en ambos modos con tests.

---

## 8. Hitos sugeridos (orden de implementación)

| Hito | Contenido | Criterio de salida |
|---|---|---|
| **M0** | Bootstrap, estructura, AGENTS.md, scripts y Docker esqueleto, app "hola mundo" con Tailwind | Los 4 scripts arrancan y limpian correctamente |
| **M1** | Auth, organizaciones, roles/permisos, layout moderno, tema claro/oscuro, i18n | Login, onboarding y navegación funcionando |
| **M2** | Catálogo: productos, variantes, categorías, campos personalizados, imágenes, importación CSV | CRUD completo + import validado |
| **M3** | Almacenes, ubicaciones, movimientos, kardex, valoración, stock disponible/reservado | Tests de reglas de stock en verde |
| **M4** | Proveedores/clientes, órdenes de compra y salida, transferencias | Flujos completos con movimientos |
| **M5** | Conteos físicos, ajustes, lotes/series/vencimientos | Conteo aprobado genera ajustes |
| **M6** | Alertas, reposición, dashboard, reportes, exportaciones | Dashboard con datos reales |
| **M7** | Escaneo QR/barras, etiquetas, API REST + OpenAPI + webhooks + API keys | Docs navegables y webhooks probados |
| **M8** | Sistema de Skills de la app + 3 skills de ejemplo | UI de skills y ejecución auditada |
| **M9** | QA, accesibilidad, seguridad, rendimiento, documentación, seed demo | Definición de Hecho completa |

---

## 9. Textos para Spec Kit

### 9.1 `/speckit.constitution`
```
Crea principios para una app web de inventario multi-empresa:
1) Calidad: TypeScript estricto, lint, tests en lógica de stock, cobertura en flujos críticos.
2) UX/Diseño: Tailwind CSS, diseño moderno, limpio y responsive, accesible (WCAG AA), modo claro/oscuro; usar la skill de diseño frontend instalada.
3) Integridad de datos: el kardex es inmutable, el stock se deriva de movimientos, operaciones transaccionales, aislamiento estricto por organización.
4) Seguridad: validación en servidor, hashing fuerte, rate limiting, auditoría, sin secretos en el repo.
5) Operación: scripts/start.sh + scripts/clean.sh (sin Docker) y docker/start.sh + docker/clean.sh (con Docker); cada clean elimina solo lo que su start creó (manifiesto en .run/).
6) Continuidad: protocolo de estado en AGENTS.md y .agent/ (STATE, LOG, DECISIONS, CHECKPOINT) actualizado tras cada tarea; ningún agente trabaja sin leerlo.
7) Extensibilidad: sistema de skills dentro de la app (skills/<nombre>/SKILL.md) con loader, permisos y auditoría.
8) Proceso: una tarea a la vez, commits pequeños con ID de tarea, nada se marca hecho sin verificación.
```

### 9.2 `/speckit.specify`
```
Construir "OmniStock", una app web de inventario para cualquier empresa. Usuarios: propietarios, administradores, gerentes de almacén, operadores y lectores. Necesidades: registrar organizaciones y usuarios con roles; catálogo de productos con variantes, kits, unidades de medida, campos personalizados, lotes, series y vencimientos; múltiples almacenes con ubicaciones; entradas, salidas, transferencias y ajustes con kardex completo y valoración de inventario; proveedores, clientes, órdenes de compra y de salida; conteos físicos con aprobación; alertas de bajo stock y vencimientos con sugerencia de reposición; dashboard y reportes exportables; importación CSV; escaneo de códigos QR/barras y etiquetas; API REST con webhooks; multi-idioma y multi-moneda; auditoría de acciones; y un sistema de skills que extienda la app. Éxito: una empresa nueva configura su inventario y registra su primer movimiento en menos de 10 minutos, y el stock mostrado siempre coincide con la suma de sus movimientos.
```

### 9.3 `/speckit.plan`
```
Stack recomendado (el agente puede justificar alternativas en DECISIONS.md): Next.js (App Router) + TypeScript estricto, Tailwind CSS, componentes accesibles (p. ej. shadcn/ui o Radix), Drizzle/Prisma, Zod para validación, autenticación con sesiones seguras, TanStack Table/Query, Recharts para gráficos, Vitest + Playwright para pruebas. Base de datos: PostgreSQL en Docker y SQLite en modo sin Docker (ver ADR 7.6). Arquitectura modular por dominio (auth, catalog, warehouses, movements, purchasing, sales, counts, alerts, reports, skills, api). Reglas de stock en una capa de servicio única y transaccional. Incluir: Dockerfile multi-stage, docker-compose con perfiles dev/prod, los 4 scripts start/clean con manifiestos en .run/, estructura de skills/ con loader y UI en /settings/skills, OpenAPI en docs/, seed demo, y el sistema de control .agent/ + AGENTS.md. Para toda UI usar la skill de diseño frontend con estética moderna (tipografía cuidada, espaciado consistente, estados vacíos, skeletons, microinteracciones sutiles).
```

---

## 10. Definición de Hecho (checklist final)

- [ ] `./scripts/start.sh` arranca la app sin Docker desde cero; `./scripts/clean.sh` la deja como estaba (solo lo que creó).
- [ ] `./docker/start.sh` arranca todo con Docker; `./docker/clean.sh` elimina contenedores, volúmenes e imágenes del proyecto.
- [ ] Ambos modos probados con seed demo y login funcional.
- [ ] Todos los módulos del Alcance 1.1 operativos.
- [ ] Reglas de stock cubiertas por tests (entradas/salidas, transferencias, reservas, valoración, no negativo).
- [ ] Aislamiento multi-tenant verificado con pruebas.
- [ ] Skills de la app: loader, UI, permisos, 3 ejemplos funcionando.
- [ ] Diseño moderno con Tailwind, responsive y accesible (revisión AA).
- [ ] Lint, typecheck, build y tests en verde.
- [ ] OpenAPI publicada y `/health` operativo.
- [ ] `README.md` completo (instalación, scripts, Docker, variables, arquitectura, cómo añadir skills).
- [ ] `.agent/STATE.md`, `LOG.md`, `DECISIONS.md`, `CHECKPOINT.json` y `SKILLS_INDEX.md` al día; un agente nuevo puede retomar leyendo solo `AGENTS.md`.

---

## 11. Instrucción final de arranque

> Lee este documento completo. Ejecuta la **Fase 0 (Bootstrap)** ahora: crea la estructura, `AGENTS.md`, la carpeta `.agent/`, detecta mis skills y Spec Kit instalados y regístralos. Luego continúa con las Fases 1 a 8 usando los textos de la Sección 9, **actualizando `STATE.md`, `LOG.md` y `CHECKPOINT.json` después de cada tarea**. Si te detienes por cualquier motivo, deja el "SIGUIENTE PASO EXACTO" escrito. No marques nada como terminado sin verificarlo.
