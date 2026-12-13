# Feature Specification: Modernización Integral v2 (Next.js 15, React 19)

**Feature Branch**: `002-v2-modernization`
**Created**: 2026-12-11
**Status**: Draft
**Input**: Mejora del proyecto existente con librerías modernas, client-side state, real-time, PWA, observabilidad

## User Scenarios & Testing

### US1 - Client-side Data Fetching con TanStack Query (Priority: P1)
Como usuario, quiero que la UI sea instantáneamente responsiva al navegar entre páginas, con datos cacheados y actualizaciones optimistas, sin esperar round-trips al servidor.

**Acceptance**:
1. Navegar entre dashboard, productos, movimientos muestra datos instantáneos (cache hit)
2. Crear/editar/eliminar actualiza la UI inmediatamente (optimistic update)
3. Datos se revalidan en background sin bloquear UI
4. Error handling con retry automático y fallback a server data

### US2 - State Management con Zustand (Priority: P1)
Como usuario, quiero estado de UI persistente (sidebar, filtros, tema, preferencias) que sobreviva a recargas y navegación.

**Acceptance**:
1. Sidebar colapsado/expandido persiste entre sesiones
2. Filtros de tablas (búsqueda, paginación, orden) persisten
3. Tema claro/oscuro/sistema persiste en localStorage
4. Notificaciones toast no duplicadas al navegar

### US3 - Formularios Modernos con React Hook Form + Zod (Priority: P1)
Como usuario, quiero formularios con validación en tiempo real, mensajes de error accesibles, y mejor UX (auto-focus, submit con Enter, etc.)

**Acceptance**:
1. Validación al escribir (onBlur/onChange) con debounce
2. Errores anunciados via aria-live para screen readers
3. Botón submit deshabilitado mientras formulario inválido
4. Soporte para campos condicionales y arrays dinámicos

### US4 - Tablas Potentes con TanStack Table (Priority: P1)
Como usuario, quiero tablas con ordenamiento multi-columna, filtros por columna, paginación server/client, selección múltiple, y column resizing.

**Acceptance**:
1. Click en header ordena (asc/desc/none), shift+click multi-columna
2. Input de filtro por columna con operadores (contiene, igual, rango)
3. Paginación con page size selector y jump to page
4. Selección múltiple con checkbox, acciones en lote
5. Column resizing persistente

### US5 - Real-time con Server-Sent Events (Priority: P2)
Como usuario, quiero ver cambios de stock, alertas y movimientos de otros usuarios en tiempo real sin recargar.

**Acceptance**:
1. Dashboard muestra movimientos nuevos al segundo
2. Alertas aparecen instantáneamente al cruzarse umbrales
3. Contadores de stock actualizan en vivo
4. Conexión se reconecta automáticamente tras pérdida

### US6 - Exportación PDF y XLSX (Priority: P2)
Como usuario, quiero exportar reportes a PDF profesional y XLSX con formato, no solo CSV plano.

**Acceptance**:
1. Reporte de existencias → PDF con tabla formateada, totales, logo
2. Kardex → XLSX con hoja por almacén, filtros, formato moneda
3. Dashboard → PDF ejecutivo con gráficos (Chart.js export)
4. Descarga streaming para archivos grandes (>10k filas)

### US7 - PWA y Soporte Offline (Priority: P2)
Como usuario, quiero poder usar la app offline para consultar stock y crear movimientos que se sincronicen al volver online.

**Acceptance**:
1. App instalable (manifest, service worker, icons)
2. Páginas críticas cacheadas (dashboard, productos, movimientos)
3. Mutaciones offline en cola (IndexedDB) → sync al online
4. Indicador visual de estado online/offline

### US8 - Observabilidad Avanzada (Priority: P2)
Como desarrollador/operador, quiero logs estructurados, métricas de rendimiento, y tracing distribuido para debug rápido.

**Acceptance**:
1. Logs JSON con requestId, userId, orgId, duration, status
2. Métricas: request latency (p50/p95/p99), error rate, cache hit rate
3. Tracing: spans para DB queries, external API calls, business logic
4. Health check extendido (DB, Redis, SSE connections, queue depth)

### US9 - Job Queue Confiable con BullMQ (Priority: P2)
Como sistema, quiero procesar webhooks, emails, alertas, reportes en background con reintentos, dead-letter, y visibilidad.

**Acceptance**:
1. Webhooks se entregan con backoff exponencial (max 5 intentos)
2. Alertas evaluadas cada minuto sin bloquear request HTTP
3. Reportes grandes generados en background, notifican al terminar
4. Dashboard de jobs: pending, active, completed, failed, retry

## Requirements

### Functional Requirements
- **FR-001**: Integrar TanStack Query v5 con Next.js 15 App Router (SSR + hydration)
- **FR-002**: Crear Zustand stores para UI state (sidebar, theme, filters, toasts)
- **FR-003**: Migrar formularios existentes a React Hook Form + Zod resolvers
- **FR-004**: Reemplazar DataTable custom con TanStack Table v8
- **FR-005**: Implementar SSE endpoint `/api/events` con canales por organización
- **FR-006**: Cliente SSE con reconexión automática y suscripción a canales
- **FR-007**: Generar PDF con @react-pdf/renderer o pdfmake
- **FR-008**: Generar XLSX con exceljs (streaming para archivos grandes)
- **FR-009**: Configurar next-pwa o workbox para Service Worker + Manifest
- **FR-010**: Implementar offline queue con IndexedDB (idb) para mutaciones
- **FR-011**: Logging estructurado con pino + correlation IDs
- **FR-012**: Métricas Prometheus expuestas en `/metrics`
- **FR-013**: OpenTelemetry tracing para Node.js + browser
- **FR-014**: BullMQ con Redis para job processing
- **FR-015**: Dashboard de jobs en `/admin/jobs` (solo admin/owner)

### Non-Functional Requirements
- **NFR-001**: Bundle size increase < 50KB gzipped for new deps
- **NFR-002**: LCP < 2.5s, INP < 200ms, CLS < 0.1 (Core Web Vitals)
- **NFR-003**: SSE connection overhead < 2MB per client
- **NFR-004**: Offline mutations sync < 5s after reconnect
- **NFR-005**: Job processing latency < 1s for high-priority jobs

## Key Entities
- **QueryClient**: TanStack Query client con SSR hydration
- **UIStore**: Zustand store para estado de UI global
- **SSEConnection**: Cliente Server-Sent Events con reconexión
- **OfflineQueue**: Cola de mutaciones pendientes en IndexedDB
- **JobQueue**: BullMQ queues para background processing
- **MetricsCollector**: Prometheus metrics exporter

## Success Criteria
- **SC-001**: Navegación instantánea entre páginas principales (cache hit > 90%)
- **SC-002**: Formularios validan en < 100ms keystroke-to-error
- **SC-003**: Tablas manejan 10k+ filas con virtualización fluida
- **SC-004**: Real-time updates visibles < 500ms tras evento servidor
- **SC-005**: PDF/XLSX exporta 50k filas en < 10s sin OOM
- **SC-006**: PWA score > 90 en Lighthouse
- **SC-007**: Logs correlacionan request→response→DB→external en < 1 click
- **SC-008**: Jobs dashboard muestra estado en tiempo real