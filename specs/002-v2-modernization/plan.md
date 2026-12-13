# Plan de Implementación: Modernización Integral v2

**Branch**: `002-v2-modernization`
**Baseline**: MVP completo (M0-M6) + v2 partial (webhooks, API keys, OpenAPI)

## Technical Context

### Stack Actual
- Next.js 15.5.29 (App Router, Server Components)
- React 19.3.1
- Tailwind CSS 4.3.5 + Radix UI primitives
- Drizzle ORM 0.45.4 + PostgreSQL
- Vitest 3.2.7 (unit) + Playwright 1.65.1 (e2e + a11y)
- Zod 4.6.7 (validación)
- ioredis 6.1.0 + @electric-sql/pglite

### Nuevas Dependencias a Agregar
```json
{
  "@tanstack/react-query": "^5.60.0",
  "@tanstack/react-table": "^8.20.0",
  "zustand": "^5.0.0",
  "react-hook-form": "^7.53.0",
  "@hookform/resolvers": "^3.9.0",
  "pdfmake": "^0.2.10",
  "exceljs": "^4.4.0",
  "next-pwa": "^5.6.0",
  "workbox-window": "^7.3.0",
  "idb": "^8.0.0",
  "pino": "^9.3.0",
  "pino-pretty": "^11.2.0",
  "prom-client": "^15.1.0",
  "@opentelemetry/api": "^1.9.0",
  "@opentelemetry/sdk-node": "^0.56.0",
  "@opentelemetry/auto-instrumentations-node": "^0.53.0",
  "bullmq": "^5.20.0",
  "chart.js": "^4.4.0",
  "react-chartjs-2": "^5.2.0"
}
```

### Architecture Decisions (ADR)

**ADR-001: TanStack Query para Server State**
- Usar `QueryClient` por request en Server Components
- HydrationBoundary en layout raíz para streaming SSR
- `staleTime: 60s`, `gcTime: 5min` por defecto
- Prefetch en Server Components, `useQuery` en Client Components
- Mutations con `onMutate`/`onError`/`onSettled` para optimistic updates

**ADR-002: Zustand para Client State**
- Stores separados por dominio: `useUIStore`, `useFilterStore`, `useToastStore`
- Persistencia selectiva con `persist` middleware (localStorage)
- No persistir estado transitorio (loading, modals)

**ADR-003: Real-time con SSE (no WebSockets)**
- SSE más simple: HTTP/2, auto-reconnect nativo, firewall-friendly
- Un endpoint `/api/events` con `channel` query param
- Canales: `org:{orgId}:movements`, `org:{orgId}:alerts`, `org:{orgId}:stock`
- Server: Redis pub/sub para fan-out a múltiples instancias

**ADR-004: PDF/XLSX Generation**
- PDF: pdfmake (declarativo, soporta tablas, fuentes, imágenes)
- XLSX: exceljs (streaming writer, formato rico, fórmulas)
- Generación en background job para reportes > 5k filas

**ADR-005: PWA con Workbox**
- `next-pwa` para integración Next.js
- Estrategia: NetworkFirst para API, StaleWhileRevalidate para assets
- Offline fallback page para navegación sin conexión
- Background sync para mutaciones offline

**ADR-006: Observabilidad**
- pino para logging JSON estructurado
- prom-client para métricas Prometheus
- OpenTelemetry auto-instrumentation para Node.js
- Correlation ID via middleware + request headers

**ADR-007: BullMQ para Jobs**
- Redis connection pool compartido
- Queues: `webhooks`, `alerts`, `reports`, `emails`, `sync`
- Job priorities: high (alerts, webhooks), normal (reports), low (emails)
- Dashboard en `/admin/jobs` con Bull Board

## Implementation Phases

### Phase 1: Foundation & Data Fetching (Week 1)
- [ ] T101 Instalar dependencias base (TanStack Query, Zustand, React Hook Form)
- [ ] T102 Configurar QueryClientProvider + HydrationBoundary en layout
- [ ] T103 Crear hooks `useQuery`/`useMutation` para endpoints principales
- [ ] T104 Migrar dashboard a client-side fetching con Suspense
- [ ] T105 Configurar Zustand stores (UI, filters, toasts) con persistencia
- [ ] T106 Testing: unit tests para hooks, integration para queries

### Phase 2: Forms & Tables (Week 1-2)
- [ ] T107 Migrar formularios a React Hook Form + Zod resolvers
- [ ] T108 Crear componente `DataTable` con TanStack Table v8
- [ ] T109 Implementar: sorting, filtering, pagination, selection, resizing
- [ ] T110 Migrar páginas: products, movements, purchases, sales, transfers
- [ ] T111 Virtualización para tablas grandes (@tanstack/react-virtual)
- [ ] T112 Testing: form validation, table interactions, accessibility

### Phase 3: Real-time (SSE) (Week 2)
- [ ] T113 Implementar endpoint SSE `/api/events` con Redis pub/sub
- [ ] T114 Crear hook `useSSE` con reconexión y suscripción a canales
- [ ] T115 Integrar en dashboard: live movements, alerts, stock counters
- [ ] T116 Notificaciones toast para eventos reales (nuevas alertas, etc.)
- [ ] T117 Testing: reconnection, multi-tab, load test 100 conexiones

### Phase 4: Export PDF/XLSX (Week 2-3)
- [ ] T118 Implementar generador PDF con pdfmake (existencias, kardex, dashboard)
- [ ] T119 Implementar generador XLSX streaming con exceljs
- [ ] T120 Crear jobs BullMQ para exportaciones grandes (>5k filas)
- [ ] T121 UI: progress indicator, descarga al completar, notificación
- [ ] T122 Testing: formatos, fuentes, archivos grandes, memoria

### Phase 5: PWA & Offline (Week 3)
- [ ] T123 Configurar next-pwa + workbox (manifest, service worker)
- [ ] T124 Estrategias de cache: API (NetworkFirst), assets (StaleWhileRevalidate)
- [ ] T125 Offline queue con IndexedDB (idb) para mutaciones
- [ ] T126 Background sync al recuperar conexión
- [ ] T127 UI: indicador online/offline, cola pendiente visible
- [ ] T128 Testing: Lighthouse PWA, offline-first flows, sync conflicts

### Phase 6: Observabilidad (Week 3-4)
- [ ] T129 Configurar pino logger con correlation IDs
- [ ] T130 Exponer métricas Prometheus en `/metrics`
- [ ] T131 OpenTelemetry auto-instrumentation (Node.js)
- [ ] T132 Health check extendido: DB, Redis, SSE, queues
- [ ] T133 Structured logging en API routes, services, jobs
- [ ] T134 Testing: log correlation, metrics accuracy, trace sampling

### Phase 7: Job Queue (BullMQ) (Week 4)
- [ ] T135 Configurar BullMQ con Redis connection pool
- [ ] T136 Migrar evaluación alertas a job programado (cron)
- [ ] T137 Migrar webhook delivery a job queue con backoff
- [ ] T138 Migrar report generation a job queue
- [ ] T139 Dashboard `/admin/jobs` con Bull Board
- [ ] T140 Testing: job retries, dead letter, priority, concurrency

### Phase 8: Polish & Verification (Week 4-5)
- [ ] T141 Code review completo, lint, typecheck
- [ ] T142 E2E tests: critical flows con nuevas features
- [ ] T143 Accessibility audit (axe + manual)
- [ ] T144 Performance audit (Lighthouse, bundle analyzer)
- [ ] T145 Documentation: README, ADRs, API docs actualizados
- [ ] T146 Verificar ambos modos: start.sh y docker/start.sh
- [ ] T147 Tag release v2.0.0

## Constitution Check (from .specify/memory/constitution.md)
- ✅ Single responsibility per module
- ✅ Explicit dependencies (DI via constructor)
- ✅ Async/await everywhere, no .Result/.Wait()
- ✅ Immutable data patterns (kardex, audit)
- ✅ Multi-tenant isolation (orgId en todo)
- ✅ Tests as documentation (unit + e2e)
- ✅ No secrets in repo (env files only)
- ✅ Reversible migrations (Drizzle)
- ✅ Accessible by default (WCAG AA)

## Risk Mitigation
| Risk | Impact | Mitigation |
|------|--------|------------|
| TanStack Query SSR complexity | High | Probar hydration en staging primero, fallback a server-only si falla |
| Bundle size increase | Medium | Code splitting, dynamic imports, tree shaking verificado |
| SSE connection scaling | Medium | Redis pub/sub horizontal scaling, connection pooling |
| Offline sync conflicts | High | Last-write-wins con timestamp, UI para resolver conflictos |
| BullMQ Redis dependency | Medium | Health checks, graceful degradation si Redis down |
| PDF/XLSX memory | High | Streaming writers, chunked processing, worker threads |

## Dependencies Between Phases
- Phase 1 → Phase 2 (hooks needed for forms/tables)
- Phase 1 → Phase 3 (QueryClient para invalidar cache desde SSE)
- Phase 3 → Phase 7 (alertas via SSE pueden trigger jobs)
- Phase 4 → Phase 7 (report jobs usan generadores PDF/XLSX)
- Phase 5 → Phase 7 (offline sync usa job queue)
- Phase 6 transversal (logging/métricas en todas las phases)