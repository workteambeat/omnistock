'use client';

import {
  QueryClient,
  QueryClientProvider,
  HydrationBoundary,
  dehydrate,
} from '@tanstack/react-query';
import { ReactNode, useState } from 'react';
import { getQueryClient, createQueryClient } from '@/lib/query/client';

interface QueryProviderProps {
  children: ReactNode;
  initialState?: ReturnType<typeof dehydrate>;
}

export function QueryProvider({ children, initialState }: QueryProviderProps) {
  const [queryClient] = useState(() => {
    if (typeof window === 'undefined') {
      return createQueryClient();
    }
    return getQueryClient();
  });

  return (
    <QueryClientProvider client={queryClient}>
      {initialState ? (
        <HydrationBoundary state={initialState}>{children}</HydrationBoundary>
      ) : (
        children
      )}
    </QueryClientProvider>
  );
}

export function QueryProviderWithState({
  children,
  initialState,
}: {
  children: ReactNode;
  initialState?: ReturnType<typeof dehydrate>;
}) {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <HydrationBoundary state={initialState}>{children}</HydrationBoundary>
    </QueryClientProvider>
  );
}

export function createHydrationState(queryClient: QueryClient) {
  return dehydrate(queryClient);
}