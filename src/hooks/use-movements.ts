'use client';

import { useApiQuery, useApiSuspenseQuery, useOptimisticMutation } from '@/hooks/use-query';
import { queryKeys, mutationKeys } from '@/lib/query/client';
import { getQueryClient } from '@/lib/query/client';
import type { Movement, MovementInput, MovementFilters } from '@/types/movements';

const API_BASE = '/api/movements';

async function fetchMovements(orgId: string, filters?: MovementFilters) {
  const params = new URLSearchParams();
  if (filters?.page) params.set('page', String(filters.page));
  if (filters?.pageSize) params.set('pageSize', String(filters.pageSize));
  if (filters?.productId) params.set('productId', filters.productId);
  if (filters?.warehouseId) params.set('warehouseId', filters.warehouseId);
  if (filters?.type) params.set('type', filters.type);
  if (filters?.from) params.set('from', filters.from);
  if (filters?.to) params.set('to', filters.to);

  const res = await fetch(`${API_BASE}?${params.toString()}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Error al cargar movimientos');
  return res.json() as Promise<{ rows: Movement[]; total: number }>;
}

async function fetchMovement(orgId: string, id: string) {
  const res = await fetch(`${API_BASE}/${id}`, { credentials: 'include' });
  if (!res.ok) throw new Error('Error al cargar movimiento');
  return res.json() as Promise<Movement>;
}

async function createMovement(data: MovementInput) {
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Error al crear movimiento' }));
    throw new Error(error.message);
  }
  return res.json() as Promise<Movement>;
}

export function useMovements(orgId: string, filters?: MovementFilters) {
  return useApiQuery(
    queryKeys.movements(orgId, filters ?? {}),
    () => fetchMovements(orgId, filters),
    { placeholderData: (prev) => prev }
  );
}

export function useMovement(orgId: string, id: string) {
  return useApiSuspenseQuery(
    queryKeys.movement(orgId, id),
    () => fetchMovement(orgId, id),
    {}
  );
}

export function useCreateMovement() {
  return useOptimisticMutation<Movement, MovementInput, Error, { previousMovements?: unknown; previousBalances?: unknown }>(
    mutationKeys.createMovement,
    createMovement,
    {
      onMutate: async (newMovement) => {
        const queryClient = getQueryClient();
        const orgId = newMovement.orgId ?? '';
        await queryClient.cancelQueries({ queryKey: queryKeys.movements(orgId) });
        await queryClient.cancelQueries({ queryKey: queryKeys.stockBalances(orgId) });

        const previousMovements = queryClient.getQueryData(queryKeys.movements(orgId));
        const previousBalances = queryClient.getQueryData(queryKeys.stockBalances(orgId));

        const optimisticMovement = {
          ...newMovement,
          id: 'temp-' + Date.now(),
          createdAt: new Date().toISOString(),
          createdBy: 'optimistic',
          quantity: String(newMovement.quantity),
          unitCost: newMovement.unitCost ? String(newMovement.unitCost) : null,
        } as Movement;

        queryClient.setQueryData(queryKeys.movements(orgId), (old: unknown) => {
          if (!old || typeof old !== 'object' || !('rows' in old)) return old;
          const oldData = old as { rows: Movement[]; total: number };
          return { ...oldData, rows: [optimisticMovement, ...oldData.rows], total: oldData.total + 1 };
        });

        return { previousMovements, previousBalances };
      },
      onError: (err, variables, context) => {
        const queryClient = getQueryClient();
        const orgId = variables.orgId ?? '';
        if (context?.previousMovements) {
          queryClient.setQueryData(queryKeys.movements(orgId), context.previousMovements);
        }
        if (context?.previousBalances) {
          queryClient.setQueryData(queryKeys.stockBalances(orgId), context.previousBalances);
        }
      },
      onSettled: (data, error, variables) => {
        const queryClient = getQueryClient();
        const orgId = variables.orgId ?? '';
        queryClient.invalidateQueries({ queryKey: queryKeys.movements(orgId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.stockBalances(orgId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(orgId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboardMetrics(orgId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.alerts(orgId) });
      },
    }
  );
}