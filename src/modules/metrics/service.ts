import { and, desc, eq, sql, gte } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { alerts, movements, products, stockBalances } from "@/lib/db/schema";
import { isInbound } from "../movements/schema";
import { getCache, setCache, deleteCachePattern } from "@/lib/redis/client";

function getCacheKey(prefix: string, orgId: string, params: Record<string, unknown> = {}): string {
  const paramStr = Object.entries(params).sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`).join("&");
  return `omnistock:${prefix}:${orgId}:${paramStr}`;
}

export interface DashboardMetrics {
  totalValue: number;
  skuCount: number;
  openAlerts: number;
  movements7d: number;
  trend: Array<{ label: string; value: number }>;
  recentMovements: Array<{
    id: string;
    type: string;
    createdAt: Date;
    quantity: string;
  }>;
}

export async function getDashboardMetrics(orgId: string, ttlSeconds = 10): Promise<DashboardMetrics> {
  const cacheKey = getCacheKey("dashboard", orgId);
  const cached = await getCache<DashboardMetrics>(cacheKey);
  if (cached) return cached;

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  const from = start.toISOString().slice(0, 10);

  const [balances, skus, openAlertsResult, movementsResult] = await Promise.all([
    db.select({ quantity: stockBalances.quantity, avgCost: stockBalances.avgCost })
      .from(stockBalances).where(eq(stockBalances.orgId, orgId)),
    db.select({ id: products.id }).from(products).where(and(eq(products.orgId, orgId), eq(products.status, "active"))),
    db.select({ value: sql<number>`count(*)::int` })
      .from(alerts)
      .where(and(eq(alerts.orgId, orgId), eq(alerts.acknowledged, false))),
    db.select({
      id: movements.id,
      type: movements.type,
      createdAt: movements.createdAt,
      quantity: movements.quantity,
    }).from(movements).where(and(
      eq(movements.orgId, orgId),
      gte(movements.createdAt, new Date(from)),
    )).orderBy(desc(movements.createdAt)).limit(500),
  ]);

  const openAlerts = Number(openAlertsResult[0]?.value ?? 0);

  const totalValue = balances.reduce((sum, row) => sum + Number(row.quantity) * Number(row.avgCost), 0);

  const buckets = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return { label: day.toISOString().slice(5, 10), value: 0 };
  });

  for (const movement of movementsResult) {
    const index = Math.floor((movement.createdAt.getTime() - start.getTime()) / 86_400_000);
    if (index >= 0 && index < buckets.length) buckets[index].value += Number(movement.quantity);
  }

  const result: DashboardMetrics = {
    totalValue,
    skuCount: skus.length,
    openAlerts: Number(openAlerts),
    movements7d: movementsResult.length,
    trend: buckets,
    recentMovements: movementsResult.slice(0, 5),
  };

  await setCache(cacheKey, result, ttlSeconds);
  return result;
}

export async function getStockValue(orgId: string, ttlSeconds = 30): Promise<number> {
  const cacheKey = getCacheKey("stockValue", orgId);
  const cached = await getCache<number>(cacheKey);
  if (cached) return cached;

  const balances = await db.select({ quantity: stockBalances.quantity, avgCost: stockBalances.avgCost })
    .from(stockBalances).where(eq(stockBalances.orgId, orgId));
  const totalValue = balances.reduce((sum, row) => sum + Number(row.quantity) * Number(row.avgCost), 0);

  await setCache(cacheKey, totalValue, ttlSeconds);
  return totalValue;
}

export async function getSkuCount(orgId: string, ttlSeconds = 30): Promise<number> {
  const cacheKey = getCacheKey("skuCount", orgId);
  const cached = await getCache<number>(cacheKey);
  if (cached) return cached;

  const result = await db.select({ value: sql<number>`count(*)::int` })
    .from(products).where(and(eq(products.orgId, orgId), eq(products.status, "active")));
  const count = Number(result[0]?.value ?? 0);

  await setCache(cacheKey, count, ttlSeconds);
  return count;
}

export async function invalidateOrgCache(orgId: string): Promise<void> {
  await deleteCachePattern(`omnistock:*:${orgId}:*`);
}

export { isInbound };