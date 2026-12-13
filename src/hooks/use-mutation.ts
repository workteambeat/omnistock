'use client';

import {
  useMutation,
  useMutationState,
  UseMutationOptions,
  MutationKey,
} from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/client';

export interface OptimisticUpdateOptions<TData, TVariables, TContext, TError = Error> {
  onMutate?: (variables: TVariables) => Promise<TContext>;
  onError?: (
    error: TError,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: TError | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

export function useApiMutation<TData, TVariables, TError = Error, TContext = unknown>(
  mutationKey: MutationKey,
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: Omit<
    UseMutationOptions<TData, TError, TVariables, TContext>,
    'mutationKey' | 'mutationFn'
  > & OptimisticUpdateOptions<TData, TVariables, TContext, TError>
) {
  return useMutation<TData, TError, TVariables, TContext>({
    mutationKey,
    mutationFn,
    ...options,
  });
}

export function useOptimisticMutation<TData, TVariables, TError = Error, TContext = unknown>(
  mutationKey: MutationKey,
  mutationFn: (variables: TVariables) => Promise<TData>,
  optimisticOptions: OptimisticUpdateOptions<TData, TVariables, TContext, TError>,
  options?: Omit<
    UseMutationOptions<TData, TError, TVariables, TContext>,
    'mutationKey' | 'mutationFn' | 'onMutate' | 'onError' | 'onSettled'
  >
) {
  return useMutation<TData, TError, TVariables, TContext>({
    mutationKey,
    mutationFn,
    ...optimisticOptions,
    ...options,
  });
}

export function useMutationStateByKey<TData, TVariables, TError = Error>(
  mutationKey: MutationKey,
  options?: {
    filter?: (mutation: {
      state: {
        status: 'idle' | 'pending' | 'success' | 'error';
        data?: TData;
        error?: TError;
        variables?: TVariables;
        submittedAt: number;
      };
    }) => boolean;
    select?: (mutation: {
      state: {
        status: 'idle' | 'pending' | 'success' | 'error';
        data?: TData;
        error?: TError;
        variables?: TVariables;
        submittedAt: number;
      };
    }) => unknown;
  }
) {
  return useMutationState({
    filters: { mutationKey },
    ...options,
  });
}

export function isMutationPending(mutationKey: MutationKey): boolean {
  const queryClient = getQueryClient();
  const mutations = queryClient.getMutationCache().findAll({ mutationKey });
  return mutations.some((m) => m.state.status === 'pending');
}

export function getMutationState(
  mutationKey?: MutationKey
) {
  const queryClient = getQueryClient();
  const mutations = mutationKey
    ? queryClient.getMutationCache().findAll({ mutationKey })
    : queryClient.getMutationCache().findAll();
  return mutations.map((m) => ({
    mutationKey: m.options.mutationKey,
    state: m.state,
  }));
}

export function clearMutationState(mutationKey: MutationKey): void {
  const queryClient = getQueryClient();
  const mutations = queryClient.getMutationCache().findAll({ mutationKey });
  mutations.forEach((m) => queryClient.getMutationCache().remove(m));
}