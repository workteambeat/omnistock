# OmniStock Constitution

## Core Principles

### I. Calidad verificable
TypeScript estricto, lint y formato obligatorios. Toda lógica de stock (entradas, salidas, transferencias, reservas, valoración, no negatividad) tiene tests unitarios. Los flujos críticos tienen cobertura end-to-end. Nada se marca como terminado sin verificación ejecutada.

### II. UX/Diseño
Tailwind CSS, diseño moderno, limpio y responsive; accesibilidad WCAG AA (contraste, foco visible, teclado, etiquetas ARIA); modo claro y oscuro que respeta la preferencia del sistema. Toda UI se construye con las skills de diseño disponibles.

### III. Integridad de datos
El kardex es inmutable; el stock se deriva siempre de los movimientos. Las operaciones de stock son transaccionales. El aislamiento por organización es estricto: toda consulta filtra por `org_id`.

### IV. Seguridad
Validación de entrada en servidor, hashing fuerte de contraseñas, rate limiting en login y API, auditoría de acciones, cabeceras seguras y ningún secreto real en el repositorio.

### V. Operación reproducibile
Cuatro scripts: `scripts/start.sh` + `scripts/clean.sh` (sin Docker) y `docker/start.sh` + `docker/clean.sh` (con Docker). Cada `clean` elimina **solo** lo que su `start` creó, usando manifiestos en `.run/`.

### VI. Continuidad
El protocolo de estado en `AGENTS.md` y `.agent/` (STATE, LOG, DECISIONS, CHECKPOINT, SKILLS_INDEX) se actualiza tras cada tarea. Ningún agente trabaja sin leerlo primero.

### VII. Extensibilidad
El sistema admite skills dentro de la app (`skills/<nombre>/SKILL.md`) con loader, permisos explícitos y auditoría. En el MVP solo se reservan los ganchos arquitectónicos; la implementación completa es v2.

### VIII. Proceso
Una tarea a la vez, commits pequeños con ID de tarea. Se sigue el flujo Spec Kit: constitution → specify → clarify → plan → tasks → implement.

### IX. Alcance explícito
El MVP comprende los hitos M0-M6. API REST/OpenAPI/webhooks/escaneo (M7), loader de skills de la app (M8) y QA avanzada (M9) quedan documentados como v2 sin bloquear el MVP.

### X. Verificación por niveles
Comprobación rápida por tarea (typecheck + lint + test unitario afectado) y comprobación completa al cerrar cada hito (build + e2e + ambos pares start/clean + prueba de aislamiento multi-tenant).

## Development Workflow
- Rama de trabajo y `specs/001-inventory-core/` como feature activa.
- Cada tarea: leer → implementar → verificar → marcar `[x]` → actualizar estado → commit `Txxx: ...`.
- Las decisiones ambiguas se registran en `DECISIONS.md` con alternativas y consecuencias.

## Governance
Esta constitución prevalece sobre otras prácticas. Toda enmienda debe documentarse en `DECISIONS.md`, actualizar esta versión y verificar que ningún artefacto quede en contradicción.

**Version**: 1.0.0 | **Ratified**: 2026-11-29 | **Last Amended**: 2026-11-29
