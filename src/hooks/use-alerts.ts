'use client';

import { useApiQuery, useOptimisticMutation } from '@/hooks/use-query';
import { queryKeys, mutationKeys } from '@/lib/query/client';
import { getQueryClient } from '@/lib/query/client';
import type { Alert, AlertFilters } from '@/types/alerts';

const API_BASE = '/api/alerts';

async function fetchAlerts(orgId: string, filters?: AlertFilters) {
  const params = new URLSearchParams();
  if (filters?.type) params.set('type', filters.type);
  if (filters?.acknowledged !== undefined) params.set('acknowledged', String(filters.acknowledged));
  if (filters?.page) params.set('page', String(filters.page));
  if (filters?.pageSize) params.set('pageSize', String(filters.pageSize));

  const res = await fetch(`${API_BASE}?${params.toString()}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Error al cargar alertas');
  return res.json() as Promise<Alert[]>;
}

async function acknowledgeAlert(id: string) {
  const res = await fetch(`${API_BASE}/${id}/acknowledge`, {
    method: 'PATCH',
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Error al reconocer alerta');
  return res.json() as Promise<Alert>;
}

export function useAlerts(orgId: string, filters?: AlertFilters) {
  return useApiQuery(
    queryKeys.alerts(orgId, filters ?? {}),
    () => fetchAlerts(orgId, filters),
    { refetchInterval: 30 * 1000, placeholderData: (prev: Alert[] | undefined) => prev }
  );
}

export function useAcknowledgeAlert() {
  return useOptimisticMutation<Alert, string, Error, { previousAlerts?: Alert[] }>(
    mutationKeys.acknowledgeAlert,
    acknowledgeAlert,
    {
      onMutate: async (id) => {
        const queryClient = getQueryClient();
        await queryClient.cancelQueries({ queryKey: queryKeys.alerts('') });

        const previousAlerts = queryClient.getQueryData<Alert[]>(queryKeys.alerts(''));

        queryClient.setQueryData(queryKeys.alerts(''), (old: Alert[] | undefined) => {
          if (!old) return old;
          return old.map((a) => (a.id === id ? { ...a, acknowledged: true } : a));
        });

        return { previousAlerts };
      },
      onError: (err, id, context) => {
        const queryClient = getQueryClient();
        if (context?.previousAlerts) {
          queryClient.setQueryData(queryKeys.alerts(''), context.previousAlerts);
        }
      },
      onSettled: () => {
        const queryClient = getQueryClient();
        queryClient.invalidateQueries({ queryKey: queryKeys.alerts('') });
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard('') });
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboardMetrics('') });
      },
    }
  );
}

export function useOpenAlertsCount(orgId: string) {
  return useApiQuery<number>(
    queryKeys.alerts(orgId, { acknowledged: false }),
    async () => {
      const alerts = await fetchAlerts(orgId, { acknowledged: false });
      return alerts.length;
    },
    { refetchInterval: 30 * 1000 }
  );
}