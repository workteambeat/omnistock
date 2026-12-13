# Skills de la PC detectadas (2026-11-29)

| Situación | Skill | Origen |
|---|---|---|
| UI y diseño visual | `web-design-engineer` | opencode skills |
| HTML/CSS/JS moderno, accesibilidad, dark mode, tablas | `modern-web-guidance` | opencode skills (obligatoria antes de escribir UI) |
| Spec Kit: specify | `speckit-specify` | opencode skills |
| Spec Kit: plan | `speckit-plan` | opencode skills |
| Spec Kit: tasks | `speckit-tasks` | opencode skills |
| Spec Kit: implement | `speckit-implement` | opencode skills |
| Hojas de cálculo / XLSX | `spreadsheet-processing-category-pointer` | opencode skills |
| Documentos / PDF | `document-processing-category-pointer` | opencode skills |
| Crear skills | `skill-authoring-category-pointer` | opencode skills |
| Exploración pesada | `caveman-explore` / subagente `explore` | opencode |
| E2E y accesibilidad automatizada | `@playwright/test` + `@axe-core/playwright` | devDependencies |

**Comandos Spec Kit creados por `specify init` en `.opencode/commands/`:** `speckit.constitution`, `speckit.specify`, `speckit.clarify`, `speckit.plan`, `speckit.tasks`, `speckit.analyze`, `speckit.implement`, `speckit.checklist`, `speckit.converge`. Ver DECISIONS.md D-003.
**CLI:** `specify 0.16.0` en `~/.local/bin/specify`, integración `opencode` detectada por `specify check`.

**Verificación final (2026-11-30):** Playwright cubre login, producto y movimiento; axe comprueba WCAG 2.1 AA en dashboard, productos, movimientos, conteos y reportes. Sin violaciones critical/serious.
