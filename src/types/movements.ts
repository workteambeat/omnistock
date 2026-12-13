export type MovementType =
  | 'purchase'
  | 'sale'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'customer_return'
  | 'supplier_return'
  | 'production'
  | 'consumption'
  | 'shrinkage'
  | 'transfer_out'
  | 'transfer_in';

export interface Movement {
  id: string;
  type: MovementType;
  productId: string;
  variantId: string | null;
  warehouseId: string;
  locationId: string | null;
  quantity: string;
  unitCost: string | null;
  lot: string | null;
  serialNumber: string | null;
  expiryDate: string | null;
  referenceType: string | null;
  referenceId: string | null;
  notes: string | null;
  orgId: string;
  createdBy: string;
  createdAt: string;
}

export interface MovementInput {
  type: MovementType;
  productId: string;
  variantId?: string;
  warehouseId: string;
  locationId?: string;
  quantity: number;
  unitCost?: number;
  lot?: string;
  serialNumber?: string;
  expiryDate?: string;
  referenceType?: string;
  referenceId?: string;
  notes?: string;
  orgId?: string;
}

export interface MovementFilters {
  page?: number;
  pageSize?: number;
  productId?: string;
  warehouseId?: string;
  type?: MovementType;
  from?: string;
  to?: string;
  [key: string]: unknown;
}

export interface StockBalance {
  id: string;
  productId: string;
  variantId: string | null;
  warehouseId: string;
  locationId: string | null;
  lot: string | null;
  serialNumber: string | null;
  quantity: string;
  reserved: string;
  avgCost: string;
  orgId: string;
  updatedAt: string;
}

export interface StockFilters {
  page?: number;
  pageSize?: number;
  productId?: string;
  warehouseId?: string;
  locationId?: string;
  lot?: string;
  availableOnly?: boolean;
  [key: string]: unknown;
}