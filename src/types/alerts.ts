export type AlertType =
  | 'out_of_stock'
  | 'low_stock'
  | 'replenishment'
  | 'expiring'
  | 'expired';

export interface Alert {
  id: string;
  type: AlertType;
  productId: string;
  warehouseId: string;
  lot: string | null;
  message: string;
  acknowledged: boolean;
  acknowledgedBy: string | null;
  acknowledgedAt: string | null;
  orgId: string;
  createdAt: string;
}

export interface AlertFilters {
  type?: AlertType;
  acknowledged?: boolean;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}