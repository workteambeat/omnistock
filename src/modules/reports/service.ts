import { and, desc, eq, gte, isNotNull, isNull, lte, sql, sum } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  alerts, movements, organizations, productVariants, products, stockBalances, warehouses,
} from "@/lib/db/schema";
import type { Product } from '@/types/catalog';
import type { StockBalance } from '@/types/movements';
import type { Movement } from '@/types/movements';
import type { Alert } from '@/types/alerts';

export interface StockReportData {
  orgName: string;
  currency: string;
  generatedAt: string;
  items: Array<{
    product: Product;
    warehouse: string;
    location: string;
    lot: string | null;
    quantity: string;
    reserved: string;
    available: string;
    avgCost: string;
    totalValue: string;
  }>;
  totals: {
    totalItems: number;
    totalValue: number;
  };
}

export interface KardexReportData {
  orgName: string;
  productName: string;
  productSku: string;
  currency: string;
  generatedAt: string;
  movements: Array<{
    date: string;
    type: string;
    warehouse: string;
    location: string;
    lot: string | null;
    qtyIn: string;
    qtyOut: string;
    balance: string;
    unitCost: string;
    reference: string;
  }>;
  summary: {
    totalIn: number;
    totalOut: number;
    finalBalance: number;
  };
}

export interface DashboardReportData {
  orgName: string;
  currency: string;
  generatedAt: string;
  metrics: {
    totalValue: number;
    skuCount: number;
    openAlerts: number;
    movementsCount: number;
  };
  trend: Array<{ label: string; value: number }>;
  recentMovements: Array<{
    date: string;
    type: string;
    product: string;
    quantity: number;
  }>;
  topProducts: Array<{ name: string; value: number; movement: number }>;
}

export interface AlertsReportData {
  orgName: string;
  generatedAt: string;
  alerts: Array<{
    id: string;
    type: string;
    product: string;
    warehouse: string;
    lot: string | null;
    message: string;
    acknowledged: boolean;
    createdAt: string;
  }>;
}

function toISOString(date: Date | string): string {
  return typeof date === 'string' ? date : date.toISOString();
}

function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('es-ES');
}

function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('es-ES');
}

export async function getStockReportData(orgId: string, filters: Record<string, unknown> = {}): Promise<StockReportData> {
  const [org] = await db.select({ name: organizations.name, currency: organizations.currency })
    .from(organizations).where(eq(organizations.id, orgId)).limit(1);
  
  const whereConditions = [eq(stockBalances.orgId, orgId)];
  
  if (filters.productId) whereConditions.push(eq(stockBalances.productId, filters.productId as string));
  if (filters.warehouseId) whereConditions.push(eq(stockBalances.warehouseId, filters.warehouseId as string));
  if (filters.lot) whereConditions.push(eq(stockBalances.lot, filters.lot as string));
  if (filters.availableOnly === 'true') whereConditions.push(sql`${stockBalances.quantity} - ${stockBalances.reserved} > 0`);

  const balances = await db.select({
    balance: stockBalances,
    product: products,
    warehouse: warehouses,
  })
  .from(stockBalances)
  .innerJoin(products, and(
    eq(products.id, stockBalances.productId),
    eq(products.orgId, orgId),
  ))
  .innerJoin(warehouses, and(
    eq(warehouses.id, stockBalances.warehouseId),
    eq(warehouses.orgId, orgId),
  ))
  .where(and(...whereConditions))
  .orderBy(products.name);

  const items = balances.map(({ balance, product, warehouse }) => {
    const quantity = Number(balance.quantity);
    const reserved = Number(balance.reserved);
    const available = quantity - reserved;
    const avgCost = Number(balance.avgCost);
    const totalValue = available * avgCost;
    
    return {
      product: {
        id: product.id,
        sku: product.sku,
        name: product.name,
        description: product.description,
        barcode: product.barcode,
        categoryId: product.categoryId,
        unitId: (product as Record<string, unknown>).unit as string ?? '',
        cost: product.cost,
        price: product.price,
        taxRate: product.taxRate,
        minStock: product.minStock,
        reorderPoint: product.reorderPoint,
        trackLot: product.trackLot,
        trackSerial: product.trackSerial,
        trackExpiry: product.trackExpiry,
        status: product.status,
        imageUrl: product.imageUrl,
        orgId: product.orgId,
        createdAt: product.createdAt instanceof Date ? product.createdAt.toISOString() : product.createdAt,
        updatedAt: (() => {
          const p = product as Record<string, unknown>;
          const updatedAt = p.updatedAt;
          if (updatedAt instanceof Date) return updatedAt.toISOString();
          if (updatedAt) return String(updatedAt);
          return product.createdAt instanceof Date ? product.createdAt.toISOString() : product.createdAt;
        })(),
      } as Product,
      warehouse: warehouse.name,
      location: balance.locationId ? 'N/A' : 'Sin ubicación',
      lot: balance.lot,
      quantity: balance.quantity,
      reserved: balance.reserved,
      available: String(available),
      avgCost: balance.avgCost,
      totalValue: String(totalValue),
    };
  });

  const totalValue = items.reduce((sum, item) => sum + Number(item.totalValue), 0);

  return {
    orgName: org?.name || 'Desconocida',
    currency: org?.currency || 'EUR',
    generatedAt: new Date().toISOString(),
    items,
    totals: { totalItems: items.length, totalValue },
  };
}

export async function getKardexReportData(orgId: string, productId: string): Promise<KardexReportData> {
  const [org] = await db.select({ name: organizations.name, currency: organizations.currency })
    .from(organizations).where(eq(organizations.id, orgId)).limit(1);
  
  const [product] = await db.select().from(products)
    .where(and(eq(products.id, productId), eq(products.orgId, orgId))).limit(1);
  
  if (!product) throw new Error('Producto no encontrado');

  const movs = await db.select({
    movement: movements,
    warehouse: warehouses,
  })
  .from(movements)
  .innerJoin(warehouses, and(
    eq(warehouses.id, movements.warehouseId),
    eq(warehouses.orgId, orgId),
  ))
  .where(and(
    eq(movements.orgId, orgId),
    eq(movements.productId, productId),
  ))
  .orderBy(movements.createdAt);

  let runningBalance = 0;
  let totalIn = 0;
  let totalOut = 0;

  const movementsData = movs.map(({ movement, warehouse }) => {
    const qty = Number(movement.quantity);
    const isInbound = ['purchase', 'adjustment_in', 'customer_return', 'production', 'supplier_return', 'transfer_in'].includes(movement.type);
    
    if (isInbound) {
      runningBalance += qty;
      totalIn += qty;
    } else {
      runningBalance -= qty;
      totalOut += qty;
    }

    return {
      date: movement.createdAt instanceof Date ? movement.createdAt.toISOString() : movement.createdAt,
      type: movement.type,
      warehouse: warehouse.name,
      location: movement.locationId ? 'N/A' : 'Sin ubicación',
      lot: movement.lot,
      qtyIn: isInbound ? String(qty) : '0',
      qtyOut: !isInbound ? String(qty) : '0',
      balance: String(runningBalance),
      unitCost: movement.unitCost,
      reference: movement.referenceType ? `${movement.referenceType}:${movement.referenceId}` : (movement.note || ''),
    };
  });

  return {
    orgName: org?.name || 'Desconocida',
    productName: product.name,
    productSku: product.sku,
    currency: org?.currency || 'EUR',
    generatedAt: new Date().toISOString(),
    movements: movementsData,
    summary: { totalIn, totalOut, finalBalance: runningBalance },
  };
}

export async function getDashboardReportData(orgId: string): Promise<DashboardReportData> {
  const [org] = await db.select({ name: organizations.name, currency: organizations.currency })
    .from(organizations).where(eq(organizations.id, orgId)).limit(1);

  const [stockValue] = await db.select({ total: sum(stockBalances.quantity) }).from(stockBalances)
    .where(eq(stockBalances.orgId, orgId));
  
  const [skuCount] = await db.select({ count: sql`count(distinct ${products.id})` })
    .from(products).where(and(eq(products.orgId, orgId), eq(products.status, 'active')));
  
  const [openAlerts] = await db.select({ count: sql`count(*)` })
    .from(alerts).where(and(eq(alerts.orgId, orgId), eq(alerts.acknowledged, false)));
  
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const [movementsCount] = await db.select({ count: sql`count(*)` })
    .from(movements).where(and(
      eq(movements.orgId, orgId),
      gte(movements.createdAt, sevenDaysAgo),
    ));

  const trendData = await db.select({
    date: sql`date(${movements.createdAt})`.as('date'),
    count: sql`count(*)`.as('count'),
  })
  .from(movements)
  .where(and(
    eq(movements.orgId, orgId),
    gte(movements.createdAt, sevenDaysAgo),
  ))
  .groupBy(sql`date(${movements.createdAt})`)
  .orderBy(sql`date(${movements.createdAt})`);

  const trend = trendData.map(t => ({
    label: formatDate(t.date as string),
    value: Number(t.count),
  }));

  const recentMovs = await db.select({
    movement: movements,
    product: products,
  })
  .from(movements)
  .innerJoin(products, and(
    eq(products.id, movements.productId),
    eq(products.orgId, orgId),
  ))
  .where(and(
    eq(movements.orgId, orgId),
    gte(movements.createdAt, sevenDaysAgo),
  ))
  .orderBy(desc(movements.createdAt))
  .limit(10);

  const recentMovements = recentMovs.map(({ movement, product }) => ({
    date: movement.createdAt instanceof Date ? movement.createdAt.toISOString() : movement.createdAt,
    type: movement.type,
    product: product.name,
    quantity: Number(movement.quantity),
  }));

  const topProductsData = await db.select({
    product: products,
    totalValue: sql`sum((${stockBalances.quantity} - ${stockBalances.reserved}) * ${stockBalances.avgCost})`.as('totalValue'),
    movementCount: sql`count(distinct ${movements.id})`.as('movementCount'),
  })
  .from(stockBalances)
  .innerJoin(products, and(
    eq(products.id, stockBalances.productId),
    eq(products.orgId, orgId),
  ))
  .leftJoin(movements, and(
    eq(movements.productId, stockBalances.productId),
    eq(movements.orgId, orgId),
    gte(movements.createdAt, sevenDaysAgo),
  ))
  .where(eq(stockBalances.orgId, orgId))
  .groupBy(products.id, products.name)
  .orderBy(desc(sql`sum((${stockBalances.quantity} - ${stockBalances.reserved}) * ${stockBalances.avgCost})`))
  .limit(10);

  const topProducts = topProductsData.map(({ product, totalValue, movementCount }) => ({
    name: product.name,
    value: Number(totalValue),
    movement: Number(movementCount),
  }));

  return {
    orgName: org?.name || 'Desconocida',
    currency: org?.currency || 'EUR',
    generatedAt: new Date().toISOString(),
    metrics: {
      totalValue: Number(stockValue?.total || 0),
      skuCount: Number(skuCount?.count || 0),
      openAlerts: Number(openAlerts?.count || 0),
      movementsCount: Number(movementsCount?.count || 0),
    },
    trend,
    recentMovements,
    topProducts,
  };
}

export async function getAlertsReportData(orgId: string, filters: Record<string, unknown> = {}): Promise<AlertsReportData> {
  const [org] = await db.select({ name: organizations.name }).from(organizations)
    .where(eq(organizations.id, orgId)).limit(1);

  const whereConditions = [eq(alerts.orgId, orgId)];
  
  if (filters.type) whereConditions.push(eq(alerts.type, filters.type as string));
  if (filters.acknowledged !== undefined) whereConditions.push(eq(alerts.acknowledged, filters.acknowledged as boolean));

  const alertsData = await db.select({
    alert: alerts,
    product: products,
    warehouse: warehouses,
  })
  .from(alerts)
  .leftJoin(products, and(
    eq(products.id, alerts.productId),
    eq(products.orgId, orgId),
  ))
  .leftJoin(warehouses, and(
    eq(warehouses.id, alerts.warehouseId),
    eq(warehouses.orgId, orgId),
  ))
  .where(and(...whereConditions))
  .orderBy(desc(alerts.createdAt));

  return {
    orgName: org?.name || 'Desconocida',
    generatedAt: new Date().toISOString(),
    alerts: alertsData.map(({ alert, product, warehouse }) => ({
      id: alert.id,
      type: alert.type,
      product: product?.name || 'Producto eliminado',
      warehouse: warehouse?.name || 'Almacén eliminado',
      lot: (alert as Record<string, unknown>).lot as string | null ?? null,
      message: alert.message,
      acknowledged: alert.acknowledged,
      createdAt: alert.createdAt instanceof Date ? alert.createdAt.toISOString() : alert.createdAt,
    })),
  };
}