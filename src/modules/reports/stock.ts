import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { products, stockBalances, warehouses } from "@/lib/db/schema";

export async function stockReport(orgId: string, filters: { warehouseId?: string } = {}) {
  const rows = await db.select({
    sku: products.sku,
    product: products.name,
    warehouse: warehouses.name,
    lot: stockBalances.lot,
    quantity: stockBalances.quantity,
    reserved: stockBalances.reserved,
    avgCost: stockBalances.avgCost,
  }).from(stockBalances)
    .innerJoin(products, eq(stockBalances.productId, products.id))
    .innerJoin(warehouses, eq(stockBalances.warehouseId, warehouses.id))
    .where(and(
      eq(stockBalances.orgId, orgId),
      filters.warehouseId ? eq(stockBalances.warehouseId, filters.warehouseId) : undefined,
    ))
    .orderBy(asc(products.sku), asc(warehouses.name));

  return rows.map((row) => ({
    ...row,
    available: String(Number(row.quantity) - Number(row.reserved)),
    value: String((Number(row.quantity) * Number(row.avgCost)).toFixed(4)),
  }));
}
