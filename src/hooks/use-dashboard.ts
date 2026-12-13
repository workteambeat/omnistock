'use client';

import { useApiSuspenseQuery } from '@/hooks/use-query';
import { queryKeys } from '@/lib/query/client';
import type { DashboardMetrics, TrendData } from '@/types/dashboard';

const API_BASE = '/api/dashboard';

async function fetchDashboardMetrics() {
  const res = await fetch(`${API_BASE}/metrics`, { credentials: 'include' });
  if (!res.ok) throw new Error('Error al cargar métricas del dashboard');
  return res.json() as Promise<DashboardMetrics>;
}

async function fetchTrendData(days = 7) {
  const res = await fetch(`${API_BASE}/trend?days=${days}`, { credentials: 'include' });
  if (!res.ok) throw new Error('Error al cargar datos de tendencia');
  return res.json() as Promise<TrendData[]>;
}

async function fetchRecentMovements(limit = 10) {
  const res = await fetch(`${API_BASE}/recent-movements?limit=${limit}`, { credentials: 'include' });
  if (!res.ok) throw new Error('Error al cargar movimientos recientes');
  return res.json() as Promise<Array<{ id: string; type: string; productName: string; quantity: number; createdAt: string }>>;
}

export function useDashboardMetrics(orgId: string) {
  return useApiSuspenseQuery(
    queryKeys.dashboardMetrics(orgId),
    () => fetchDashboardMetrics(),
    { staleTime: 30 * 1000 }
  );
}

export function useTrendData(orgId: string, days = 7) {
  return useApiSuspenseQuery(
    ['trend', orgId, days],
    () => fetchTrendData(days),
    { staleTime: 60 * 1000 }
  );
}

export function useRecentMovements(orgId: string, limit = 10) {
  return useApiSuspenseQuery(
    ['recent-movements', orgId, limit],
    () => fetchRecentMovements(limit),
    { staleTime: 30 * 1000 }
  );
}

export function useDashboardData(orgId: string) {
  const metrics = useDashboardMetrics(orgId);
  const trend = useTrendData(orgId);
  const recentMovements = useRecentMovements(orgId);

  return {
    metrics,
    trend,
    recentMovements,
    isLoading: metrics.isLoading || trend.isLoading || recentMovements.isLoading,
    isError: metrics.isError || trend.isError || recentMovements.isError,
    error: metrics.error || trend.error || recentMovements.error,
  };
}