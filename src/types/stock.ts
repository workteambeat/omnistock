import type { StockBalance, StockFilters } from './movements';

export type { StockBalance, StockFilters };

export interface StockValue {
  totalValue: string;
  currency: string;
}

export interface SkuCount {
  count: number;
}

export interface StockMovementSummary {
  productId: string;
  productName: string;
  sku: string;
  totalIn: string;
  totalOut: string;
  currentStock: string;
  reserved: string;
  available: string;
}