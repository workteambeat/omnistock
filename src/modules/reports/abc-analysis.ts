import { db } from "@/lib/db/client";
import { and, eq, gte, sql } from "drizzle-orm";
import { movements, products, stockBalances } from "@/lib/db/schema";

export interface ABCItem {
  productId: string;
  sku: string;
  name: string;
  totalValue: number;
  totalQuantity: number;
  movementCount: number;
  avgMovementValue: number;
  category: "A" | "B" | "C";
  cumulativePercentage: number;
}

export interface ABCAnalysisResult {
  items: ABCItem[];
  summary: {
    totalProducts: number;
    totalValue: number;
    categoryA: { count: number; percentage: number; valuePercentage: number };
    categoryB: { count: number; percentage: number; valuePercentage: number };
    categoryC: { count: number; percentage: number; valuePercentage: number };
  };
}

export async function abcAnalysis(
  orgId: string,
  options: { from?: string; to?: string; limit?: number } = {}
): Promise<ABCAnalysisResult> {
  const { from, to, limit = 100 } = options;

  // Get movement data aggregated by product
  const movementData = await db
    .select({
      productId: movements.productId,
      totalQuantity: sql<string>`sum(${movements.quantity})`,
      totalValue: sql<string>`sum(${movements.quantity} * ${movements.unitCost})`,
      movementCount: sql<number>`count(*)::int`,
    })
    .from(movements)
    .where(and(
      eq(movements.orgId, orgId),
      from ? gte(movements.createdAt, new Date(from)) : undefined,
      to ? gte(movements.createdAt, new Date(to)) : undefined,
    ))
    .groupBy(movements.productId);

  // Get product details
  const productDetails = await db
    .select({
      id: products.id,
      sku: products.sku,
      name: products.name,
    })
    .from(products)
    .where(eq(products.orgId, orgId));

  const productMap = new Map(productDetails.map((p) => [p.id, p]));

  // Calculate ABC items
  const items: Omit<ABCItem, "category" | "cumulativePercentage">[] = movementData
    .map((m) => {
      const product = productMap.get(m.productId);
      const totalValue = Number(m.totalValue);
      const totalQuantity = Number(m.totalQuantity);
      const movementCount = Number(m.movementCount);

      return {
        productId: m.productId,
        sku: product?.sku ?? "Unknown",
        name: product?.name ?? "Unknown",
        totalValue,
        totalQuantity,
        movementCount,
        avgMovementValue: movementCount > 0 ? totalValue / movementCount : 0,
      };
    })
    .sort((a, b) => b.totalValue - a.totalValue)
    .slice(0, limit);

  // Calculate total value for percentage calculations
  const totalValue = items.reduce((sum, item) => sum + item.totalValue, 0);

  // Classify into ABC categories
  let cumulativeValue = 0;
  const classifiedItems: ABCItem[] = items.map((item) => {
    cumulativeValue += item.totalValue;
    const cumulativePercentage = (cumulativeValue / totalValue) * 100;

    let category: "A" | "B" | "C";
    if (cumulativePercentage <= 80) {
      category = "A";
    } else if (cumulativePercentage <= 95) {
      category = "B";
    } else {
      category = "C";
    }

    return {
      ...item,
      category,
      cumulativePercentage,
    };
  });

  // Calculate summary
  const categoryA = classifiedItems.filter((i) => i.category === "A");
  const categoryB = classifiedItems.filter((i) => i.category === "B");
  const categoryC = classifiedItems.filter((i) => i.category === "C");

  const categoryAValue = categoryA.reduce((sum, i) => sum + i.totalValue, 0);
  const categoryBValue = categoryB.reduce((sum, i) => sum + i.totalValue, 0);
  const categoryCValue = categoryC.reduce((sum, i) => sum + i.totalValue, 0);

  return {
    items: classifiedItems,
    summary: {
      totalProducts: classifiedItems.length,
      totalValue,
      categoryA: {
        count: categoryA.length,
        percentage: (categoryA.length / classifiedItems.length) * 100,
        valuePercentage: (categoryAValue / totalValue) * 100,
      },
      categoryB: {
        count: categoryB.length,
        percentage: (categoryB.length / classifiedItems.length) * 100,
        valuePercentage: (categoryBValue / totalValue) * 100,
      },
      categoryC: {
        count: categoryC.length,
        percentage: (categoryC.length / classifiedItems.length) * 100,
        valuePercentage: (categoryCValue / totalValue) * 100,
      },
    },
  };
}

export interface CoverageReportItem {
  productId: string;
  sku: string;
  name: string;
  currentStock: number;
  avgDailyConsumption: number;
  daysOfCoverage: number;
  reorderPoint: number;
  needsReorder: boolean;
  suggestedOrderQuantity: number;
}

export async function coverageReport(
  orgId: string,
  options: { days?: number; warehouseId?: string } = {}
): Promise<CoverageReportItem[]> {
  const { days = 30, warehouseId } = options;

  // Get current stock
  const stockData = await db
    .select({
      productId: stockBalances.productId,
      quantity: stockBalances.quantity,
      reserved: stockBalances.reserved,
    })
    .from(stockBalances)
    .where(and(
      eq(stockBalances.orgId, orgId),
      warehouseId ? eq(stockBalances.warehouseId, warehouseId) : undefined,
    ));

  // Get consumption data (outbound movements in the last N days)
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const consumptionData = await db
    .select({
      productId: movements.productId,
      totalConsumed: sql<string>`sum(${movements.quantity})`,
      daysWithConsumption: sql<number>`count(distinct date(${movements.createdAt}))::int`,
    })
    .from(movements)
    .where(and(
      eq(movements.orgId, orgId),
      eq(movements.type, "sale"),
      gte(movements.createdAt, startDate),
      warehouseId ? eq(movements.warehouseId, warehouseId) : undefined,
    ))
    .groupBy(movements.productId);

  // Get product details
  const productDetails = await db
    .select({
      id: products.id,
      sku: products.sku,
      name: products.name,
      reorderPoint: products.reorderPoint,
    })
    .from(products)
    .where(eq(products.orgId, orgId));

  const productMap = new Map(productDetails.map((p) => [p.id, p]));
  const consumptionMap = new Map(consumptionData.map((c) => [c.productId, c]));

  // Calculate coverage
  const coverageItems: CoverageReportItem[] = stockData
    .map((stock) => {
      const product = productMap.get(stock.productId);
      const consumption = consumptionMap.get(stock.productId);

      const currentStock = Number(stock.quantity) - Number(stock.reserved);
      const totalConsumed = Number(consumption?.totalConsumed ?? 0);
      const daysWithConsumption = Number(consumption?.daysWithConsumption ?? 1);
      const avgDailyConsumption = totalConsumed / Math.max(daysWithConsumption, 1);

      const daysOfCoverage = avgDailyConsumption > 0 ? currentStock / avgDailyConsumption : Infinity;
      const reorderPoint = Number(product?.reorderPoint ?? 0);
      const needsReorder = currentStock <= reorderPoint;

      // Suggest order quantity to reach 30 days of coverage
      const targetStock = avgDailyConsumption * 30;
      const suggestedOrderQuantity = Math.max(0, targetStock - currentStock);

      return {
        productId: stock.productId,
        sku: product?.sku ?? "Unknown",
        name: product?.name ?? "Unknown",
        currentStock,
        avgDailyConsumption,
        daysOfCoverage: Math.min(daysOfCoverage, 999), // Cap at 999 days
        reorderPoint,
        needsReorder,
        suggestedOrderQuantity: Math.ceil(suggestedOrderQuantity),
      };
    })
    .filter((item) => item.avgDailyConsumption > 0 || item.currentStock > 0)
    .sort((a, b) => a.daysOfCoverage - b.daysOfCoverage);

  return coverageItems;
}