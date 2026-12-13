# Tasks: Inventario global para cualquier empresa (MVP)

**Input**: [plan.md](./plan.md), [spec.md](./spec.md)
**Alcance**: M0-M6. Criterio por tarea: verificación rápida (typecheck + lint + test afectado).

## Fase 0-6: Spec Kit

- [x] T001 Escribir constitución desde Sección 9.1 · `spec: constitution` · criterio: 10 principios sin placeholders
- [x] T002 Escribir spec.md y checklist de calidad · `spec: specify` · criterio: 24 FR, 6 SC, 0 clarificaciones
- [x] T003 Resolver ambigüedades en DECISIONS.md · `spec: clarify` · criterio: D-001..D-005 registradas
- [x] T004 Escribir plan.md con ADR de BD · `spec: plan` · criterio: ADR-001..003 y constitution check
- [x] T005 Generar tasks.md atómico · `spec: tasks` · criterio: dependencias y marcas [P]
- [x] T006 Revisar consistencia spec/plan/tasks · `spec: analyze` · criterio: informe sin contradicciones

## M0: Bootstrap ✅

- [x] T007 Inicializar repo, .gitignore, .env.example y README mínimo · criterio: commit T000
- [x] T008 Crear estructura de Sección 4 y plantillas .agent/ · criterio: 5 archivos presentes
- [x] T009 Inicializar Spec Kit con integración opencode · criterio: 9 comandos en .opencode/commands
- [x] T010 Crear app mínima con Tailwind y /health · criterio: build OK
- [x] T011 Crear esquema Drizzle y migración inicial · criterio: 23 tablas generadas
- [x] T012 Crear scripts/start.sh + clean.sh con manifiesto · criterio: arranque, healthcheck y limpieza verificados
- [x] T013 Crear docker/Dockerfile + compose + start/clean · criterio: compose config válido

## M1: Organización, acceso y layout

- [x] T014 [P] Esquemas Zod de registro, login y producto · `src/lib/validation/` · criterio: rechaza email inválido y password corta
- [x] T015 Servicio de hash de contraseñas con scrypt · `src/lib/auth/password.ts` · criterio: test verify positivo/negativo
- [x] T016 Servicio de sesiones con expiración y cookie HttpOnly · `src/lib/auth/session.ts` · criterio: test de expiración
- [x] T017 [P] `requireUser()` con orgId y control de roles · `src/lib/auth/require-user.ts` · criterio: rechaza rol sin permiso
- [x] T018 POST /api/auth/register (organización + propietario) · `src/app/api/auth/register/` · criterio: crea org y usuario, nunca acepta orgId del cliente
- [x] T019 POST /api/auth/login + rate limiting · `src/app/api/auth/login/` · criterio: 5 intentos fallidos bloquean
- [x] T020 POST /api/auth/logout · `src/app/api/auth/logout/` · criterio: invalida sesión y cookie
- [x] T021 Página /login con formulario accesible · `src/app/login/` · criterio: labels, autocomplete, errores aria-live
- [x] T022 [P] Página /onboarding (moneda, timezone, idioma, tipo) · `src/app/onboarding/` · criterio: guarda preferencias
- [x] T023 Layout de app con nav, skip link y selector de tema · `src/components/app-shell.tsx` · criterio: navegable por teclado
- [x] T024 Toggle de tema con 3 estados y persistencia · `src/components/theme-toggle.tsx` · criterio: meta color-scheme sin FOUC
- [x] T025 [P] Diccionario i18n ES/EN y helper t() · `src/lib/i18n/` · criterio: claves completas en ambos idiomas
- [x] T026 Middleware de protección de rutas · `src/middleware.ts` · criterio: /dashboard redirige a /login sin sesión
- [x] T027 Prueba de aislamiento multi-tenant (2 organizaciones) · `src/tests/tenant.test.ts` · criterio: 0 filas cruzadas
- [x] T028 Gate M1: build + tests + flujo login manual · criterio: login, onboarding y navegación funcionando

## M2: Catálogo de productos

- [x] T029 [P] CRUD categorías con jerarquía · `src/modules/catalog/service.ts` · criterio: padre válido dentro de la org
- [x] T030 [P] CRUD productos con SKU único por org · `src/modules/catalog/service.ts` · criterio: duplicate SKU rechazado
- [x] T031 Variantes de producto · `src/modules/catalog/service.ts` · criterio: SKU único por org y producto asociado
- [x] T032 Kits/combos y conversión de unidades · `src/modules/catalog/service.ts` · criterio: componentes pertenecen a la org
- [x] T033 Campos personalizados (definiciones y valores) · `src/modules/catalog/service.ts` · criterio: tipos validados
- [x] T034 [P] API /api/products lista paginada y filtros · `src/app/api/products/route.ts` · criterio: server-side pagination
- [x] T035 API POST /api/products y PATCH/DELETE /api/products/[id] · `src/app/api/products/` · criterio: orgId de sesión
- [x] T036 Página /products con tabla responsive · `src/app/(app)/products/` · criterio: thead sticky y tarjetas <600px
- [x] T037 Formulario de producto con validación · `src/components/product-form.tsx` · criterio: errores por campo, aria-describedby
- [x] T038 [P] Importación CSV con validación y vista previa · `src/modules/catalog/service.ts` · criterio: errores por fila antes de aplicar
- [x] T039 API /api/catalog/import (preview + commit) · `src/app/api/catalog/import/route.ts` · criterio: commit atómico
- [x] T040 Gate M2: CRUD completo + import validado · criterio: build + tests + prueba manual

## M3: Almacenes, movimientos y kardex

- [x] T041 [P] CRUD almacenes · `src/modules/warehouses/warehouses.ts` · criterio: código único por org
- [x] T042 CRUD ubicaciones jerárquicas · `src/modules/warehouses/locations.ts` · criterio: ciclos rechazados
- [x] T043 [P] Tipos y esquemas Zod de movimiento · `src/modules/movements/schema.ts` · criterio: cantidad > 0
- [x] T044 Servicio de stock: entrada con costo promedio ponderado · `src/modules/movements/service.ts` · criterio: test de promedio
- [x] T045 Servicio de stock: salida con no negatividad y reservas · `src/modules/movements/service.ts` · criterio: test de rechazo
- [x] T046 Movimientos por lote/serie/vencimiento · `src/modules/movements/service.ts` · criterio: atributos obligatorios si el producto los exige
- [x] T047 Transacción atómica movimiento + saldo + auditoría · `src/modules/movements/service.ts` · criterio: rollback si falla auditoría
- [x] T048 API /api/movements POST y GET (kardex) · `src/app/api/movements/` · criterio: kardex inmutable (PATCH/DELETE 405)
- [x] T049 [P] Consulta de saldos por almacén/ubicación/lote · `src/modules/movements/balances.ts` · criterio: disponible = cantidad - reservado
- [x] T050 Página /movements con formulario y kardex · `src/app/(app)/movements/` · criterio: tabla responsive
- [x] T051 [P] Tests de reglas de stock (entrada/salida/promedio) · `src/tests/stock.test.ts` · criterio: verde
- [x] T052 Tests de no negatividad y concurrencia · `src/tests/stock-negative.test.ts` · criterio: verde
- [x] T053 Test de aislamiento en movimientos · `src/tests/movement-tenant.test.ts` · criterio: 0 filas cruzadas
- [x] T054 [P] Configuración de stock negativo por organización · `src/modules/organizations/settings.ts` · criterio: flag respetado
- [x] T055 Gate M3: tests de reglas de stock en verde · criterio: build + npm test

## M4: Compras, ventas y transferencias

- [x] T056 [P] CRUD proveedores y clientes · `src/modules/purchasing/partners.ts` · criterio: tipo válido y orgId
- [x] T057 [P] Órdenes de compra con estados · `src/modules/purchasing/orders.ts` · criterio: transiciones válidas
- [x] T058 Recepción parcial/total genera entradas · `src/modules/purchasing/receive.ts` · criterio: movimiento por lo recibido
- [x] T059 [P] Órdenes de salida con estados · `src/modules/sales/orders.ts` · criterio: transiciones válidas
- [x] T060 Reserva de stock en orden de salida · `src/modules/sales/reserve.ts` · criterio: disponible baja, reservado sube
- [x] T061 Despacho genera salida y libera reserva · `src/modules/sales/dispatch.ts` · criterio: reservado a cero
- [x] T062 [P] Transferencias con estados borrador/tránsito/recibida · `src/modules/transfers/service.ts` · criterio: transiciones válidas
- [x] T063 Envío de transferencia descuenta origen · `src/modules/transfers/service.ts` · criterio: movimiento de salida
- [x] T064 Recepción parcial acredita destino · `src/modules/transfers/service.ts` · criterio: movimiento de entrada
- [x] T065 [P] Páginas /purchases, /sales, /transfers · `src/app/(app)/` · criterio: formularios accesibles
- [x] T066 Gate M4: flujos completos con movimientos · criterio: tests e2e de compra-venta-transferencia

## M5: Conteos, ajustes y trazabilidad

- [x] T067 [P] Sesiones de conteo con líneas esperadas · `src/modules/counts/service.ts` · criterio: estado open
- [x] T068 Registro de cantidades contadas · `src/modules/counts/service.ts` · criterio: diferencia calculada
- [x] T069 Aprobación genera movimientos de ajuste · `src/modules/counts/service.ts` · criterio: sesión closed + kardex
- [x] T070 [P] Vista de conteo optimizada para móvil · `src/app/(app)/counts/` · criterio: objetivo táctil ≥24px
- [x] T071 Historial de auditoría consultable · `src/modules/audit/service.ts` · criterio: filtros por entidad y fecha
- [x] T072 [P] Reglas FEFO/FIFO para vencimientos · `src/modules/movements/valuation.ts` · criterio: test de selección
- [x] T073 Visualización de lotes y series en el catálogo · `src/app/(app)/products/[id]/` · criterio: datos por lote
- [x] T074 Gate M5: conteo aprobado genera ajustes · criterio: tests en verde

## M6: Alertas, dashboard y reportes

- [x] T075 [P] Detección de bajo stock y sin stock · `src/modules/alerts/service.ts` · criterio: umbral por producto/almacén
- [x] T076 Detección de próximos a vencer y vencidos · `src/modules/alerts/service.ts` · criterio: fecha comparada con hoy
- [x] T077 Sugerencia de reposición · `src/modules/alerts/service.ts` · criterio: cantidad = punto de reorden - disponible
- [x] T078 [P] API /api/alerts y reconocimiento · `src/app/api/alerts/` · criterio: orgId de sesión
- [x] T079 Dashboard con valor total, SKUs, bajo stock y movimientos · `src/app/(app)/dashboard/` · criterio: datos reales
- [x] T080 [P] Gráfico de tendencia con tabla alternativa · `src/components/trend-chart.tsx` · criterio: tabla semántica accesible
- [x] T081 Reporte de existencias por almacén · `src/modules/reports/stock.ts` · criterio: filas por producto/almacén
- [x] T082 [P] Reporte de kardex y valoración · `src/modules/reports/kardex.ts` · criterio: coincide con movimientos
- [x] T083 Exportación CSV · `src/modules/reports/export.ts` · criterio: cabeceras y UTF-8
- [x] T084 Página /reports con filtros y exportación · `src/app/(app)/reports/` · criterio: descarga funcional
- [x] T085 Gate M6: dashboard con datos reales · criterio: build + tests + prueba manual

## QA y cierre

- [x] T086 [P] Tests e2e de flujos críticos con Playwright · `tests/e2e/` · criterio: login, producto, movimiento
- [x] T087 Revisión de accesibilidad AA (axe + teclado) · criterio: 0 violaciones críticas
- [x] T088 Revisión de seguridad: validación, rate limit, secretos · criterio: sin secretos en repo
- [x] T089 Ejecutar Definition of Done (Sección 10 adaptada) · criterio: ítems aplicables en verde
- [x] T090 Verificar ambos modos con seed y login · criterio: start.sh y docker/start.sh
- [x] T091 README completo (instalación, scripts, Docker, variables, arquitectura) · criterio: reproduce desde cero
- [x] T092 Actualizar .agent/STATE, LOG, DECISIONS, CHECKPOINT y SKILLS_INDEX · criterio: agente nuevo puede retomar
- [x] T093 Commit final y tag m6 · criterio: git log limpio
- [x] T094 Documentar v2 (M7, M8, QA avanzada) en README · criterio: alcance explícito
- [x] T095 Estado "Completado" · criterio: CHECKPOINT phase=completado

## Ganchos v2 (no implementados en esta ejecución)

- API REST/OpenAPI/webhooks/API keys (M7) · módulo `src/modules/api/`
- Loader de skills de la app y UI /settings/skills (M8) · módulo `src/modules/skills/` y `skills/`
- Escaneo QR/barras, etiquetas, XLSX/PDF y email (M7/M9)

## Dependencies

- M1 depende de M0; M2 de M1; M3 de M2; M4 de M3; M5 de M3; M6 de M3-M5.
- T027 (aislamiento) se repite en T053 para movimientos.
- `[P]` = paralelizable con otras tareas del mismo bloque; no implica commit compartido.
