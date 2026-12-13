'use client';

import {
  useQuery,
  useSuspenseQuery,
  useQueries,
  useSuspenseQueries,
  UseQueryOptions,
  UseSuspenseQueryOptions,
  QueryKey,
} from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/client';

export function useApiQuery<TData, TError = Error>(
  queryKey: QueryKey,
  queryFn: () => Promise<TData>,
  options?: Omit<
    UseQueryOptions<TData, TError, TData, QueryKey>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery<TData, TError, TData, QueryKey>({
    queryKey,
    queryFn,
    ...options,
  });
}

export function useApiSuspenseQuery<TData, TError = Error>(
  queryKey: QueryKey,
  queryFn: () => Promise<TData>,
  options?: Omit<
    UseSuspenseQueryOptions<TData, TError, TData, QueryKey>,
    'queryKey' | 'queryFn'
  >
) {
  return useSuspenseQuery<TData, TError, TData, QueryKey>({
    queryKey,
    queryFn,
    ...options,
  });
}

export function useApiQueries<TData, TError = Error>(
  queries: Array<{
    queryKey: QueryKey;
    queryFn: () => Promise<TData>;
    options?: Omit<
      UseQueryOptions<TData, TError, TData, QueryKey>,
      'queryKey' | 'queryFn'
    >;
  }>
) {
  return useQueries({
    queries: queries.map((q) => ({
      queryKey: q.queryKey,
      queryFn: q.queryFn,
      ...q.options,
    })),
  });
}

export function useApiSuspenseQueries<TData, TError = Error>(
  queries: Array<{
    queryKey: QueryKey;
    queryFn: () => Promise<TData>;
    options?: Omit<
      UseSuspenseQueryOptions<TData, TError, TData, QueryKey>,
      'queryKey' | 'queryFn'
    >;
  }>
) {
  return useSuspenseQueries({
    queries: queries.map((q) => ({
      queryKey: q.queryKey,
      queryFn: q.queryFn,
      ...q.options,
    })),
  });
}

export function prefetchQuery<TData>(
  queryKey: QueryKey,
  queryFn: () => Promise<TData>,
  options?: {
    staleTime?: number;
  }
) {
  const queryClient = getQueryClient();
  return queryClient.prefetchQuery({
    queryKey,
    queryFn,
    staleTime: options?.staleTime ?? 60 * 1000,
  });
}

export function invalidateQuery(queryKey: QueryKey, exact = false) {
  const queryClient = getQueryClient();
  return queryClient.invalidateQueries({ queryKey, exact });
}

export function setQueryData<TData>(queryKey: QueryKey, data: TData) {
  const queryClient = getQueryClient();
  queryClient.setQueryData(queryKey, data);
}

export function getQueryData<TData>(queryKey: QueryKey): TData | undefined {
  const queryClient = getQueryClient();
  return queryClient.getQueryData<TData>(queryKey);
}

export function removeQuery(queryKey: QueryKey, exact = false) {
  const queryClient = getQueryClient();
  queryClient.removeQueries({ queryKey, exact });
}

export function cancelQuery(queryKey: QueryKey) {
  const queryClient = getQueryClient();
  return queryClient.cancelQueries({ queryKey });
}

// Re-export mutation hooks
export {
  useApiMutation,
  useOptimisticMutation,
  useMutationStateByKey,
  isMutationPending,
  getMutationState,
  clearMutationState,
} from './use-mutation';