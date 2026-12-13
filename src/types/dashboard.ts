export interface DashboardMetrics {
  totalValue: number;
  skuCount: number;
  openAlerts: number;
  movementsCount: number;
}

export interface TrendData {
  label: string;
  value: number;
}

export interface RecentMovement {
  id: string;
  type: string;
  productName: string;
  quantity: number;
  createdAt: string;
}