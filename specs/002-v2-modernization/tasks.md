# Tasks: Modernización Integral v2

**Input**: [plan.md](./plan.md), [spec.md](./spec.md)
**Alcance**: Fases 1-8. Criterio por tarea: typecheck + lint + test afectado.

## Phase 1: Foundation & Data Fetching

- [ ] T101 Instalar dependencias: @tanstack/react-query, @tanstack/react-table, zustand, react-hook-form, @hookform/resolvers, pdfmake, exceljs, next-pwa, workbox-window, idb, pino, pino-pretty, prom-client, @opentelemetry/api, @opentelemetry/sdk-node, @opentelemetry/auto-instrumentations-node, bullmq, chart.js, react-chartjs-2
- [ ] T102 Crear `src/lib/query/client.ts` con QueryClient factory (SSR-safe, staleTime 60s)
- [ ] T103 Crear `src/components/providers/query-provider.tsx` con HydrationBoundary
- [ ] T104 Actualizar `src/app/layout.tsx` para envolver app con QueryProvider
- [ ] T105 Crear hooks genéricos: `src/hooks/use-query.ts`, `src/hooks/use-mutation.ts`
- [ ] T106 Crear hooks de dominio: `useProducts`, `useMovements`, `useAlerts`, `useStock`, `useDashboard`
- [ ] T107 Migrar `src/app/(app)/dashboard/page.tsx` a Client Component con useSuspenseQuery
- [ ] T108 Crear `src/lib/stores/ui-store.ts` (sidebar, theme, modals, toasts)
- [ ] T109 Crear `src/lib/stores/filter-store.ts` (filtros por página con persist)
- [ ] T110 Actualizar theme-toggle para usar Zustand store
- [ ] T111 Tests: `src/tests/query-client.test.ts`, `src/tests/stores.test.ts`

## Phase 2: Forms & Tables

- [ ] T112 Crear `src/lib/forms/form-utils.ts` (Zod resolvers, error formatting)
- [ ] T113 Migrar `src/components/product-form.tsx` a React Hook Form
- [ ] T114 Migrar `src/components/movement-form.tsx` a React Hook Form
- [ ] T115 Migrar `src/components/login-form.tsx`, `register-form.tsx` a RHF
- [ ] T116 Migrar `src/components/import-csv-form.tsx` a RHF
- [ ] T117 Crear `src/components/ui/data-table-v2.tsx` con TanStack Table v8
- [ ] T118 Implementar features: sorting (multi), filtering (per-column), pagination, row selection, column resizing, virtualization
- [ ] T119 Migrar `src/components/product-table.tsx` a DataTable v2
- [ ] T120 Migrar tablas en: movements, purchases, sales, transfers, counts, alerts, reports
- [ ] T121 Crear `src/components/ui/table-toolbar.tsx` (search, filters, export, density)
- [ ] T122 Tests: `src/tests/forms.test.ts`, `src/tests/data-table-v2.test.ts`

## Phase 3: Real-time (SSE)

- [ ] T123 Crear `src/lib/sse/server.ts` con Redis pub/sub (canales org:{orgId}:*)
- [ ] T124 Crear endpoint `src/app/api/events/route.ts` (GET con SSE, auth via cookie)
- [ ] T125 Crear hook `src/hooks/use-sse.ts` (reconexión exponencial, heartbeat, channels)
- [ ] T126 Integrar en dashboard: live movements feed, alert notifications, stock counters
- [ ] T127 Crear `src/components/ui/live-indicator.tsx` (estado conexión, latencia)
- [ ] T128 Emitir eventos desde services: movements, alerts, stock changes
- [ ] T129 Tests: `src/tests/sse.test.ts`, e2e: multi-tab sync, reconnection

## Phase 4: Export PDF/XLSX

- [ ] T130 Crear `src/modules/reports/pdf-generator.ts` (pdfmake: existencias, kardex, dashboard)
- [ ] T131 Crear `src/modules/reports/xlsx-generator.ts` (exceljs streaming: existencias, kardex, ABC)
- [ ] T132 Crear API `src/app/api/reports/export/route.ts` (POST: tipo, formato, filtros → jobId)
- [ ] T133 Crear job BullMQ `report-generation` con progress tracking
- [ ] T134 UI: `src/components/report-export-dialog.tsx` (progreso, descarga, notificación)
- [ ] T135 Migrar `/reports` y `/reports/advanced` para usar nuevos exports
- [ ] T136 Tests: `src/tests/pdf-generator.test.ts`, `src/tests/xlsx-generator.test.ts`

## Phase 5: PWA & Offline

- [ ] T137 Configurar `next-pwa` en `next.config.ts` (manifest, sw, workbox)
- [ ] T138 Crear `public/manifest.json` (name, icons, shortcuts, display: standalone)
- [ ] T139 Configurar workbox: NetworkFirst (API), StaleWhileRevalidate (assets), CacheFirst (fonts)
- [ ] T140 Crear `src/lib/offline/queue.ts` (IndexedDB con idb: mutaciones pendientes)
- [ ] T141 Crear `src/hooks/use-offline.ts` (online/offline, cola, sync automático)
- [ ] T142 Crear `src/components/ui/offline-indicator.tsx` (badge, pending count, force sync)
- [ ] T143 Registrar service worker en layout, manejar updates
- [ ] T144 Tests: `src/tests/offline-queue.test.ts`, e2e: offline create movement → sync

## Phase 6: Observabilidad

- [ ] T145 Crear `src/lib/observability/logger.ts` (pino con child loggers, correlation ID)
- [ ] T146 Crear `src/lib/observability/metrics.ts` (prom-client: histograms, counters, gauges)
- [ ] T147 Crear `src/app/api/metrics/route.ts` (GET → Prometheus exposition format)
- [ ] T148 Configurar OpenTelemetry en `instrumentation.ts` (auto-instrumentation Node)
- [ ] T149 Actualizar middleware para correlation ID (request-id header, response header)
- [ ] T150 Instrumentar services clave: movements, stock, alerts, webhooks
- [ ] T151 Extender health check: `src/app/api/health/route.ts` (DB, Redis, SSE, queues)
- [ ] T152 Tests: `src/tests/observability.test.ts`

## Phase 7: Job Queue (BullMQ)

- [ ] T153 Crear `src/lib/queue/client.ts` (Redis connection pool, BullMQ queues)
- [ ] T154 Definir queues: `webhooks`, `alerts`, `reports`, `emails`, `sync`
- [ ] T155 Migrar `src/modules/webhooks/service.ts` delivery a job `webhook-delivery`
- [ ] T156 Migrar `src/modules/jobs/alert-evaluator.ts` a job programado `alert-evaluation` (cron)
- [ ] T157 Migrar report generation a job `report-generation` (desde Phase 4)
- [ ] T158 Crear `src/modules/queue/dashboard.ts` (Bull Board integration)
- [ ] T159 Crear página `src/app/(app)/admin/jobs/page.tsx` (solo admin/owner)
- [ ] T160 Configurar workers en `docker/docker-compose.yml` (separar web/worker)
- [ ] T161 Tests: `src/tests/bullmq.test.ts`, e2e: job retry, priority, dead letter

## Phase 8: Polish & Verification

- [ ] T162 Ejecutar `npm run lint` y `npm run typecheck` - cero errores
- [ ] T163 Ejecutar `npm run test` - todos verdes
- [ ] T164 Ejecutar `npm run test:e2e` - flujos críticos verdes
- [ ] T165 Ejecutar `npm run test:a11y` - 0 violaciones críticas
- [ ] T166 Bundle analyzer: `npm run build && npx @next/bundle-analyzer` - verificar tamaño
- [ ] T167 Lighthouse CI: PWA > 90, Performance > 90, Accessibility > 95
- [ ] T168 Actualizar README con nuevas features, scripts, arquitectura
- [ ] T169 Verificar `scripts/start.sh` y `docker/start.sh` funcionan desde cero
- [ ] T170 Actualizar `.agent/STATE.md`, LOG, CHECKPOINT, DECISIONS, SKILLS_INDEX
- [ ] T171 Commit final y tag v2.0.0

## Dependencies
- Phase 1 (T101-T111) bloquea Phase 2, 3
- Phase 2 (T112-T122) independiente de Phase 3
- Phase 3 (T123-T129) requiere Phase 1 (QueryClient para invalidar)
- Phase 4 (T130-T136) requiere Phase 7 (jobs) para reportes grandes
- Phase 5 (T137-T144) independiente
- Phase 6 (T145-T152) transversal (logging en todo)
- Phase 7 (T153-T161) requiere Phase 4 (report jobs), Phase 3 (alert jobs)
- Phase 8 (T162-T171) requiere todas las phases completadas