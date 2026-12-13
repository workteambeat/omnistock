import {
  QueryClient,
  defaultShouldDehydrateQuery,
  isServer,
  MutationKey,
  QueryKey,
} from '@tanstack/react-query';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
        retry: (failureCount, error) => {
          if (error instanceof Response && error.status >= 400 && error.status < 500) {
            return false;
          }
          return failureCount < 3;
        },
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        retry: false,
      },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === 'pending',
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

export function getQueryClient(): QueryClient {
  if (isServer) {
    return makeQueryClient();
  }
  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient();
  }
  return browserQueryClient;
}

export function createQueryClient(): QueryClient {
  return makeQueryClient();
}

export const queryKeys = {
  org: (orgId: string) => ['org', orgId] as QueryKey,
  organizations: () => ['organizations'] as QueryKey,
  products: (orgId: string, filters?: Record<string, unknown>) =>
    ['products', orgId, filters] as QueryKey,
  product: (orgId: string, id: string) => ['product', orgId, id] as QueryKey,
  categories: (orgId: string) => ['categories', orgId] as QueryKey,
  movements: (orgId: string, filters?: Record<string, unknown>) =>
    ['movements', orgId, filters] as QueryKey,
  movement: (orgId: string, id: string) => ['movement', orgId, id] as QueryKey,
  stockBalances: (orgId: string, filters?: Record<string, unknown>) =>
    ['stock-balances', orgId, filters] as QueryKey,
  stockBalance: (orgId: string, productId: string, warehouseId: string) =>
    ['stock-balance', orgId, productId, warehouseId] as QueryKey,
  warehouses: (orgId: string) => ['warehouses', orgId] as QueryKey,
  warehouse: (orgId: string, id: string) => ['warehouse', orgId, id] as QueryKey,
  locations: (orgId: string, warehouseId: string) =>
    ['locations', orgId, warehouseId] as QueryKey,
  alerts: (orgId: string, filters?: Record<string, unknown>) =>
    ['alerts', orgId, filters] as QueryKey,
  alert: (orgId: string, id: string) => ['alert', orgId, id] as QueryKey,
  dashboard: (orgId: string) => ['dashboard', orgId] as QueryKey,
  dashboardMetrics: (orgId: string) => ['dashboard-metrics', orgId] as QueryKey,
  purchases: (orgId: string, filters?: Record<string, unknown>) =>
    ['purchases', orgId, filters] as QueryKey,
  purchase: (orgId: string, id: string) => ['purchase', orgId, id] as QueryKey,
  sales: (orgId: string, filters?: Record<string, unknown>) =>
    ['sales', orgId, filters] as QueryKey,
  sale: (orgId: string, id: string) => ['sale', orgId, id] as QueryKey,
  transfers: (orgId: string, filters?: Record<string, unknown>) =>
    ['transfers', orgId, filters] as QueryKey,
  transfer: (orgId: string, id: string) => ['transfer', orgId, id] as QueryKey,
  counts: (orgId: string, filters?: Record<string, unknown>) =>
    ['counts', orgId, filters] as QueryKey,
  count: (orgId: string, id: string) => ['count', orgId, id] as QueryKey,
  partners: (orgId: string, type?: string) =>
    ['partners', orgId, type] as QueryKey,
  partner: (orgId: string, id: string) => ['partner', orgId, id] as QueryKey,
  reports: {
    stock: (orgId: string, filters?: Record<string, unknown>) =>
      ['reports', 'stock', orgId, filters] as QueryKey,
    kardex: (orgId: string, filters?: Record<string, unknown>) =>
      ['reports', 'kardex', orgId, filters] as QueryKey,
    abc: (orgId: string, filters?: Record<string, unknown>) =>
      ['reports', 'abc', orgId, filters] as QueryKey,
  },
  webhooks: (orgId: string) => ['webhooks', orgId] as QueryKey,
  webhook: (orgId: string, id: string) => ['webhook', orgId, id] as QueryKey,
  apiKeys: (orgId: string) => ['api-keys', orgId] as QueryKey,
  audit: (orgId: string, filters?: Record<string, unknown>) =>
    ['audit', orgId, filters] as QueryKey,
  settings: (orgId: string) => ['settings', orgId] as QueryKey,
  notifications: (orgId: string) => ['notifications', orgId] as QueryKey,
} as const;

export const mutationKeys = {
  createProduct: ['create', 'product'] as MutationKey,
  updateProduct: ['update', 'product'] as MutationKey,
  deleteProduct: ['delete', 'product'] as MutationKey,
  importProducts: ['import', 'products'] as MutationKey,
  createMovement: ['create', 'movement'] as MutationKey,
  createWarehouse: ['create', 'warehouse'] as MutationKey,
  updateWarehouse: ['update', 'warehouse'] as MutationKey,
  deleteWarehouse: ['delete', 'warehouse'] as MutationKey,
  createLocation: ['create', 'location'] as MutationKey,
  updateLocation: ['update', 'location'] as MutationKey,
  deleteLocation: ['delete', 'location'] as MutationKey,
  acknowledgeAlert: ['acknowledge', 'alert'] as MutationKey,
  createPurchase: ['create', 'purchase'] as MutationKey,
  receivePurchase: ['receive', 'purchase'] as MutationKey,
  createSale: ['create', 'sale'] as MutationKey,
  reserveSale: ['reserve', 'sale'] as MutationKey,
  dispatchSale: ['dispatch', 'sale'] as MutationKey,
  createTransfer: ['create', 'transfer'] as MutationKey,
  sendTransfer: ['send', 'transfer'] as MutationKey,
  receiveTransfer: ['receive', 'transfer'] as MutationKey,
  createCount: ['create', 'count'] as MutationKey,
  recordCount: ['record', 'count'] as MutationKey,
  approveCount: ['approve', 'count'] as MutationKey,
  createPartner: ['create', 'partner'] as MutationKey,
  updatePartner: ['update', 'partner'] as MutationKey,
  deletePartner: ['delete', 'partner'] as MutationKey,
  createWebhook: ['create', 'webhook'] as MutationKey,
  updateWebhook: ['update', 'webhook'] as MutationKey,
  deleteWebhook: ['delete', 'webhook'] as MutationKey,
  createApiKey: ['create', 'api-key'] as MutationKey,
  revokeApiKey: ['revoke', 'api-key'] as MutationKey,
  updateSettings: ['update', 'settings'] as MutationKey,
  exportReport: ['export', 'report'] as MutationKey,
} as const;

export function getQueryKey(queryKey: QueryKey): string {
  return JSON.stringify(queryKey);
}

export function invalidateQueries(
  queryClient: QueryClient,
  queryKey: QueryKey,
  exact = false
): Promise<void> {
  return queryClient.invalidateQueries({ queryKey, exact });
}

export function setQueryData<T>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  data: T
): void {
  queryClient.setQueryData(queryKey, data);
}

export function getQueryData<T>(
  queryClient: QueryClient,
  queryKey: QueryKey
): T | undefined {
  return queryClient.getQueryData<T>(queryKey);
}

export function removeQueries(
  queryClient: QueryClient,
  queryKey: QueryKey,
  exact = false
): void {
  queryClient.removeQueries({ queryKey, exact });
}