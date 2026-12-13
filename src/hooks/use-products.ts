'use client';

import { useApiQuery, useApiSuspenseQuery, useApiMutation, useOptimisticMutation } from '@/hooks/use-query';
import { queryKeys, mutationKeys } from '@/lib/query/client';
import { getQueryClient } from '@/lib/query/client';
import type { Product, ProductInput, ProductFilters } from '@/types/catalog';

const API_BASE = '/api/products';

async function fetchProducts(orgId: string, filters?: ProductFilters) {
  const params = new URLSearchParams();
  if (filters?.page) params.set('page', String(filters.page));
  if (filters?.pageSize) params.set('pageSize', String(filters.pageSize));
  if (filters?.search) params.set('search', filters.search);
  if (filters?.categoryId) params.set('categoryId', filters.categoryId);
  if (filters?.status) params.set('status', filters.status);
  if (filters?.barcode) params.set('barcode', filters.barcode);

  const res = await fetch(`${API_BASE}?${params.toString()}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Error al cargar productos');
  return res.json() as Promise<{ rows: Product[]; total: number; page: number; pageSize: number }>;
}

async function fetchProduct(orgId: string, id: string) {
  const res = await fetch(`${API_BASE}/${id}`, { credentials: 'include' });
  if (!res.ok) throw new Error('Error al cargar producto');
  return res.json() as Promise<Product>;
}

async function createProduct(data: ProductInput) {
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Error al crear producto' }));
    throw new Error(error.message);
  }
  return res.json() as Promise<Product>;
}

async function updateProduct({ id, data }: { id: string; data: Partial<ProductInput> }) {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Error al actualizar producto' }));
    throw new Error(error.message);
  }
  return res.json() as Promise<Product>;
}

async function deleteProduct(id: string) {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Error al eliminar producto');
  return res.json() as Promise<{ success: boolean }>;
}

async function importProducts(data: { file: string; preview: boolean }) {
  const res = await fetch('/api/catalog/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Error al importar' }));
    throw new Error(error.message);
  }
  return res.json() as Promise<{ preview: unknown[]; errors: unknown[] }>;
}

export function useProducts(orgId: string, filters?: ProductFilters) {
  return useApiQuery(
    queryKeys.products(orgId, filters ?? {}),
    () => fetchProducts(orgId, filters),
    { placeholderData: (prev) => prev }
  );
}

export function useProduct(orgId: string, id: string) {
  return useApiSuspenseQuery(
    queryKeys.product(orgId, id),
    () => fetchProduct(orgId, id),
    {}
  );
}

export function useCreateProduct() {
  return useOptimisticMutation<Product, ProductInput, Error, { previousProducts?: unknown }>(
    mutationKeys.createProduct,
    createProduct,
    {
      onMutate: async (newProduct) => {
        const queryClient = getQueryClient();
        const orgId = newProduct.orgId ?? '';
        await queryClient.cancelQueries({ queryKey: queryKeys.products(orgId) });

        const previousProducts = queryClient.getQueryData(queryKeys.products(orgId));

        queryClient.setQueryData(queryKeys.products(orgId), (old: unknown) => {
          if (!old || typeof old !== 'object' || !('rows' in old)) return old;
          const oldData = old as { rows: Product[]; total: number };
          const optimisticProduct = { ...newProduct, id: 'temp-' + Date.now(), createdAt: new Date().toISOString(), imageUrl: null, orgId: '', updatedAt: new Date().toISOString(), cost: String(newProduct.cost ?? 0), price: String(newProduct.price ?? 0), taxRate: String(newProduct.taxRate ?? 0), minStock: String(newProduct.minStock ?? 0), reorderPoint: String(newProduct.reorderPoint ?? 0) } as Product;
          return { ...oldData, rows: [optimisticProduct, ...oldData.rows], total: oldData.total + 1 };
        });

        return { previousProducts };
      },
      onError: (err, variables, context) => {
        const queryClient = getQueryClient();
        if (context?.previousProducts) {
          queryClient.setQueryData(queryKeys.products(variables.orgId ?? ''), context.previousProducts);
        }
      },
      onSettled: (data, error, variables) => {
        const queryClient = getQueryClient();
        queryClient.invalidateQueries({ queryKey: queryKeys.products(variables.orgId ?? '') });
      },
    }
  );
}

export function useUpdateProduct() {
  return useOptimisticMutation<Product, { id: string; data: Partial<ProductInput> }, Error, { previousProduct?: Product; previousProducts?: unknown }>(
    mutationKeys.updateProduct,
    updateProduct,
    {
      onMutate: async ({ id, data }) => {
        const queryClient = getQueryClient();
        const orgId = data.orgId ?? '';
        await queryClient.cancelQueries({ queryKey: queryKeys.product(orgId, id) });
        await queryClient.cancelQueries({ queryKey: queryKeys.products(orgId) });

        const previousProduct = queryClient.getQueryData<Product | undefined>(queryKeys.product(orgId, id));
        const previousProducts = queryClient.getQueryData(queryKeys.products(orgId));

        queryClient.setQueryData(queryKeys.product(orgId, id), (old: Product | undefined) => ({
          ...old,
          ...data,
        } as Product));

        queryClient.setQueryData(queryKeys.products(orgId), (old: unknown) => {
          if (!old || typeof old !== 'object' || !('rows' in old)) return old;
          const oldData = old as { rows: Product[]; total: number };
          return {
            ...oldData,
            rows: oldData.rows.map((p: Product) => (p.id === id ? { ...p, ...data } : p)),
          };
        });

        return { previousProduct: previousProduct ?? undefined, previousProducts };
      },
      onError: (err, variables, context) => {
        const queryClient = getQueryClient();
        if (context?.previousProduct) {
          queryClient.setQueryData(queryKeys.product(variables.data.orgId ?? '', variables.id), context.previousProduct);
        }
        if (context?.previousProducts) {
          queryClient.setQueryData(queryKeys.products(variables.data.orgId ?? ''), context.previousProducts);
        }
      },
      onSettled: (data, error, variables) => {
        const queryClient = getQueryClient();
        queryClient.invalidateQueries({ queryKey: queryKeys.product(variables.data.orgId ?? '', variables.id) });
        queryClient.invalidateQueries({ queryKey: queryKeys.products(variables.data.orgId ?? '') });
      },
    }
  );
}

export function useDeleteProduct() {
  return useApiMutation(mutationKeys.deleteProduct, deleteProduct, {
    onSuccess: () => {
      const queryClient = getQueryClient();
      queryClient.invalidateQueries({ queryKey: queryKeys.products('') });
    },
  });
}

export function useImportProducts() {
  return useApiMutation(mutationKeys.importProducts, importProducts);
}