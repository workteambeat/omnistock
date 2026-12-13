# Performance Improvements Todo

## 1. Índices críticos (schema.ts) ✅
- [x] movements: (orgId, productId, createdAt) ✓ existe
- [x] movements: (orgId, warehouseId, createdAt) ✓ existe
- [x] stockBalances: (orgId, productId, warehouseId) ✓ existe
- [x] **NUEVO**: stockBalances: (orgId, productId, warehouseId, locationId, lot) - para getBalance
- [x] **NUEVO**: alerts: (orgId, type, acknowledged, createdAt) - para listAlerts
- [x] **NUEVO**: movements: (orgId, referenceType, referenceId) - para kardex por documento
- [x] **NUEVO**: stockBalances: (orgId, warehouseId, quantity) - para low stock queries
- [x] **NUEVO**: products: (orgId, status) - para listar activos
- [x] **NUEVO**: purchaseOrderItems: (orgId, orderId, productId) - para recepción
- [x] **NUEVO**: salesOrderItems: (orgId, orderId, productId) - para despacho

## 2. evaluateAlerts con SQL aggregation (alerts/service.ts) ✅
- [x] Reemplazar loops JS con consultas SQL que agregan
- [x] Usar CTEs para: out_of_stock, low_stock, replenishment, expiring/expired
- [x] Insert masivo de alertas nuevas

## 3. getMovements optimizado (movements/service.ts) ✅
- [x] Select solo columnas necesarias (no SELECT *)
- [x] Cursor-based pagination (WHERE createdAt < lastSeen) en lugar de OFFSET
- [x] Añadir índice para cursor pagination (ya existe movements_org_created_idx)

## 4. Connection pooling (lib/db/client.ts) ✅
- [x] Configurar pool para PostgreSQL (Docker) - max=10, min=2, idleTimeout=30s
- [x] Configurar PGlite para modo sin Docker
- [x] Añadir timeouts y retry logic (withRetry helper)

## 5. Cache/dashboard metrics (dashboard/page.tsx + nuevo módulo) ✅
- [x] Crear módulo `metrics/service.ts` con queries agregadas
- [x] Cache en memoria con TTL (10s dashboard, 30s stock/sku) para dashboard
- [x] Invalidation automática en applyMovement, reserveStock, releaseReservation, commitImport

## 6. Batch insert CSV import (catalog/service.ts) ✅
- [x] commitImport: usar insert masivo con onConflictDoNothing
- [x] Evitar N queries por fila (una query para fetch existing SKUs, una para batch insert)

---

## Resumen de cambios

### Archivos modificados:
- `src/lib/db/schema.ts` - 10 nuevos índices compuestos
- `src/modules/alerts/service.ts` - evaluateAlerts reescrito con SQL (elimina N+1)
- `src/modules/movements/service.ts` - getMovements con column selection + cursor pagination + cache invalidation
- `src/lib/db/client.ts` - Connection pooling + retry logic
- `src/modules/metrics/service.ts` - Nuevo módulo con cache TTL para dashboard
- `src/app/(app)/dashboard/page.tsx` - Usa metrics service
- `src/modules/catalog/service.ts` - commitImport con batch insert

### Verificación:
- ✅ npm test (25/25 unit tests)
- ✅ npm run typecheck
- ✅ npm run lint
- ✅ npm run build (23 rutas)
- ✅ npm run test:e2e (4/4 Playwright tests)