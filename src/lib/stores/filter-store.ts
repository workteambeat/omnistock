import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface TableFilters {
  search: string;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  columnFilters: Record<string, unknown>;
}

export interface PageFilters {
  products: TableFilters;
  movements: TableFilters;
  purchases: TableFilters;
  sales: TableFilters;
  transfers: TableFilters;
  counts: TableFilters;
  alerts: TableFilters;
  warehouses: TableFilters;
  partners: TableFilters;
  reports: TableFilters;
}

const defaultFilters: TableFilters = {
  search: '',
  page: 1,
  pageSize: 20,
  sortBy: '',
  sortOrder: 'asc',
  columnFilters: {},
};

const defaultPageFilters: PageFilters = {
  products: { ...defaultFilters, sortBy: 'name' },
  movements: { ...defaultFilters, sortBy: 'createdAt', sortOrder: 'desc' },
  purchases: { ...defaultFilters, sortBy: 'createdAt', sortOrder: 'desc' },
  sales: { ...defaultFilters, sortBy: 'createdAt', sortOrder: 'desc' },
  transfers: { ...defaultFilters, sortBy: 'createdAt', sortOrder: 'desc' },
  counts: { ...defaultFilters, sortBy: 'createdAt', sortOrder: 'desc' },
  alerts: { ...defaultFilters, sortBy: 'createdAt', sortOrder: 'desc' },
  warehouses: { ...defaultFilters, sortBy: 'name' },
  partners: { ...defaultFilters, sortBy: 'name' },
  reports: { ...defaultFilters, sortBy: 'createdAt', sortOrder: 'desc' },
};

interface FilterState {
  filters: PageFilters;
  setFilters: (page: keyof PageFilters, filters: Partial<TableFilters>) => void;
  resetFilters: (page: keyof PageFilters) => void;
  resetAllFilters: () => void;
  getFilters: (page: keyof PageFilters) => TableFilters;
}

export const useFilterStore = create<FilterState>()(
  persist(
    (set, get) => ({
      filters: defaultPageFilters,
      setFilters: (page, newFilters) =>
        set((state) => ({
          filters: {
            ...state.filters,
            [page]: { ...state.filters[page], ...newFilters },
          },
        })),
      resetFilters: (page) =>
        set((state) => ({
          filters: {
            ...state.filters,
            [page]: defaultPageFilters[page],
          },
        })),
      resetAllFilters: () => set({ filters: defaultPageFilters }),
      getFilters: (page) => get().filters[page],
    }),
    {
      name: 'omnistock-filters',
      storage: createJSONStorage(() => localStorage),
    }
  )
);