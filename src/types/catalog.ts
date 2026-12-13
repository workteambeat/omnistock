export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  barcode: string | null;
  categoryId: string | null;
  unitId: string;
  cost: string;
  price: string;
  taxRate: string;
  minStock: string;
  reorderPoint: string;
  trackLot: boolean;
  trackSerial: boolean;
  trackExpiry: boolean;
  status: 'active' | 'discontinued';
  imageUrl: string | null;
  orgId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  sku: string;
  name: string;
  description?: string;
  barcode?: string;
  categoryId?: string;
  unitId: string;
  cost?: number;
  price?: number;
  taxRate?: number;
  minStock?: number;
  reorderPoint?: number;
  trackLot?: boolean;
  trackSerial?: boolean;
  trackExpiry?: boolean;
  status?: 'active' | 'discontinued';
  orgId?: string;
}

export interface ProductFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
  status?: string;
  barcode?: string;
  [key: string]: unknown;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  parentId: string | null;
  orgId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInput {
  name: string;
  description?: string;
  parentId?: string;
}

export interface Unit {
  id: string;
  name: string;
  symbol: string;
  baseUnitId: string | null;
  conversionFactor: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
}

export interface UnitInput {
  name: string;
  symbol: string;
  baseUnitId?: string;
  conversionFactor?: number;
}

export interface CustomFieldDefinition {
  id: string;
  name: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'select';
  options: string[] | null;
  required: boolean;
  entityType: 'product' | 'variant' | 'movement' | 'partner';
  orgId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomFieldValue {
  id: string;
  definitionId: string;
  entityId: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}