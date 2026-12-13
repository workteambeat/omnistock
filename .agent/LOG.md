# Bitácora
Formato: `YYYY-MM-DD HH:MM | Txxx | acción | resultado | skill: usada|ninguna | commit: hash`

2026-11-29 11:10 | T000 | crear estructura base, plan corregido y plantillas de control | ok | skill: modern-web-guidance | commit: 69d4962
2026-11-29 16:35 | T000 | verificar start.sh/clean.sh/healthcheck, build, lint y typecheck | ok | skill: modern-web-guidance | commit: 69d4962
2026-11-30 14:08 | T040 | retomar proyecto: revisión del plan y verificación de lint, typecheck, build y tests | ok (5/5 tests) | skill: ninguna | commit: 553c2c6
2026-11-30 14:08 | T040 | reconciliar STATE/CHECKPOINT/LOG al estado real y corregir referencia D-002 en AGENTS.md | ok | skill: ninguna | commit: 05072c0
2026-11-30 14:12 | T034-T039 | documentar D-006, corregir rutas de tareas y completar API de productos e importación CSV | ok (typecheck, lint, tests 7/7) | skill: ninguna | commit: dd26495
2026-11-30 14:20 | T036-T040 | completar UI de catálogo y verificar gate M2 con build, tests y flujo HTTP | ok | skill: modern-web-guidance, web-design-engineer | commit: 4b59832
2026-11-30 14:25 | T041-T043 | CRUD de almacenes, ubicaciones jerárquicas y esquemas de movimiento | ok (typecheck, lint, tests 10/10) | skill: ninguna | commit: 2ade43f
2026-11-30 14:35 | T044-T054 | servicio de stock, API de kardex, UI de movimientos y tests de reglas | ok (typecheck, lint, tests 17/17) | skill: modern-web-guidance, web-design-engineer | commit: 9427103
2026-11-30 14:46 | T056-T066 | socios, órdenes, reservas, despacho, transferencias y gate M4 | ok (typecheck, lint, build, tests 21/21, flujo HTTP) | skill: modern-web-guidance, web-design-engineer | commit: db970d3
2026-11-30 14:50 | T067-T074 | conteos, ajustes, auditoría, FEFO y gate M5 | ok (typecheck, lint, build, tests 23/23, flujo HTTP) | skill: modern-web-guidance, web-design-engineer | commit: 012e34a
2026-11-30 14:55 | T075-T085 | alertas, dashboard, reportes CSV y gate M6 | ok (typecheck, lint, build, tests 25/25, flujo HTTP) | skill: modern-web-guidance, web-design-engineer | commit: 298cbe0
2026-11-30 15:15 | T086-T095 | e2e, axe AA, seguridad, ambos modos, README y cierre MVP | ok (typecheck, lint, tests 25/25, build 23 rutas, e2e 2/2, login local y Docker) | skill: modern-web-guidance, web-design-engineer | commit: fbe440c
2026-11-30 15:25 | fix(start) | selección autónoma del siguiente puerto libre | ok (bash -n, prueba con 3000/3001 ocupados -> 3002) | skill: n/a | commit: f6f8088
2026-11-30 23:12 | fix(start/dev) | puerto libre compartido y arranque real en primer plano | ok (4100/4101 ocupados -> 4102, health 200; dev y start; build + e2e; Docker login 200) | skill: n/a | commit: b55bfda
2026-12-10 14:12 | feat(ui/scripts) | scripts mejorados (spinners, verbose, timeouts), 15 componentes Radix UI, 3 familias Unicode algorítmicas | ok (typecheck, lint, build 23 rutas, tests 25/25, e2e critical+a11y AA) | skill: web-design-engineer, modern-web-guidance, web-development-category-pointer | commit: bdc66d1
2026-12-10 14:30 | T101 | iniciar M7: migración BD webhooks/api_keys/webhook_deliveries | en progreso | skill: web-development-category-pointer, modern-web-guidance | commit: pending
2026-12-10 14:45 | T101 | migración BD aplicada (3 tablas: webhooks, api_keys, webhook_deliveries) | ok | skill: web-development-category-pointer | commit: 1dbb03e
2026-12-10 15:00 | T102 | API Keys CRUD + middleware autenticación (Bearer + X-API-Key) | ok | skill: web-development-category-pointer, modern-web-guidance | commit: 1dbb03e
2026-12-10 15:30 | T103 | Webhook delivery persistente con reintentos backoff exponencial | ok | skill: web-development-category-pointer | commit: 1dbb03e
2026-12-10 16:00 | T107 | OpenAPI extendido: apiKeyAuth, webhook deliveries, api-keys paths | ok | skill: modern-web-guidance | commit: 1dbb03e
2026-12-11 00:15 | M7 | 4/12 tareas completadas (T101-T103, T107); typecheck+lint+build OK; 11/25 tests pasan | commit: 1dbb03e
