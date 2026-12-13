'use client';

import { useApiQuery, useApiSuspenseQuery } from '@/hooks/use-query';
import { queryKeys } from '@/lib/query/client';
import type { StockBalance, StockFilters } from '@/types/stock';

const API_BASE = '/api/stock';

async function fetchStockBalances(orgId: string, filters?: StockFilters) {
  const params = new URLSearchParams();
  if (filters?.page) params.set('page', String(filters.page));
  if (filters?.pageSize) params.set('pageSize', String(filters.pageSize));
  if (filters?.productId) params.set('productId', filters.productId);
  if (filters?.warehouseId) params.set('warehouseId', filters.warehouseId);
  if (filters?.locationId) params.set('locationId', filters.locationId);
  if (filters?.lot) params.set('lot', filters.lot);
  if (filters?.availableOnly) params.set('availableOnly', 'true');

  const res = await fetch(`${API_BASE}?${params.toString()}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Error al cargar saldos de stock');
  return res.json() as Promise<{ rows: StockBalance[]; total: number }>;
}

async function fetchStockBalance(orgId: string, productId: string, warehouseId: string) {
  const params = new URLSearchParams({ productId, warehouseId });
  const res = await fetch(`${API_BASE}/balance?${params.toString()}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Error al cargar saldo de stock');
  return res.json() as Promise<StockBalance>;
}

async function fetchStockValue() {
  const res = await fetch(`${API_BASE}/value`, { credentials: 'include' });
  if (!res.ok) throw new Error('Error al cargar valor de inventario');
  return res.json() as Promise<{ totalValue: string; currency: string }>;
}

async function fetchSkuCount() {
  const res = await fetch(`${API_BASE}/sku-count`, { credentials: 'include' });
  if (!res.ok) throw new Error('Error al cargar conteo de SKUs');
  return res.json() as Promise<{ count: number }>;
}

export function useStockBalances(orgId: string, filters?: StockFilters) {
  return useApiQuery(
    queryKeys.stockBalances(orgId, filters ?? {}),
    () => fetchStockBalances(orgId, filters),
    { placeholderData: (prev: { rows: StockBalance[]; total: number } | undefined) => prev, refetchInterval: 60 * 1000 }
  );
}

export function useStockBalance(orgId: string, productId: string, warehouseId: string) {
  return useApiSuspenseQuery(
    queryKeys.stockBalance(orgId, productId, warehouseId),
    () => fetchStockBalance(orgId, productId, warehouseId),
    {}
  );
}

export function useStockValue(orgId: string) {
  return useApiQuery(
    ['stock-value', orgId],
    () => fetchStockValue(),
    { staleTime: 5 * 60 * 1000 }
  );
}

export function useSkuCount(orgId: string) {
  return useApiQuery(
    ['sku-count', orgId],
    () => fetchSkuCount(),
    { staleTime: 5 * 60 * 1000 }
  );
}