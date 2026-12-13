# AGENTS.md: Léeme primero

## Al iniciar cualquier sesión (en este orden)
1. Lee `.agent/STATE.md` (dónde estamos y cuál es el siguiente paso exacto).
2. Lee `.agent/CHECKPOINT.json`.
3. Lee las últimas 30 líneas de `.agent/LOG.md` y `git log --oneline -15`.
4. Lee `.specify/memory/constitution.md` y el `specs/001-inventory-core/tasks.md` activo.
5. Lee `.agent/SKILLS_INDEX.md` y usa las skills que apliquen.
6. Ejecuta `git status`: si hay cambios sin commit, revisa si pertenecen a la tarea en curso y termínala o revierte con criterio, y regístralo.

## Reglas
- Una tarea a la vez. Marca `[x]` en tasks.md solo tras verificarla.
- Tras cada tarea: actualiza STATE.md, agrega línea a LOG.md, actualiza CHECKPOINT.json y haz commit `Txxx: descripción`.
- Antes de detenerte o si el contexto se agota: escribe el "Siguiente paso exacto" en STATE.md.
- Nunca borres historia de LOG.md. Nunca inventes que algo funciona: verifícalo.
- Decisiones nuevas → DECISIONS.md.
- Lo que cree un start.sh debe quedar en su manifiesto para que su clean.sh lo elimine.
- Alcance actual: MVP M0-M6. M7/M8 y QA avanzada diferidos a v2 (ver DECISIONS.md D-002).
