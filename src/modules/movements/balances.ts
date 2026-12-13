import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { stockBalances } from "@/lib/db/schema";

export async function getBalances(
  orgId: string,
  filters: { productId?: string; warehouseId?: string; locationId?: string } = {},
) {
  const rows = await db.select().from(stockBalances).where(and(
    eq(stockBalances.orgId, orgId),
    filters.productId ? eq(stockBalances.productId, filters.productId) : undefined,
    filters.warehouseId ? eq(stockBalances.warehouseId, filters.warehouseId) : undefined,
    filters.locationId ? eq(stockBalances.locationId, filters.locationId) : undefined,
  )).orderBy(asc(stockBalances.productId));
  return rows.map((row) => ({
    ...row,
    available: Number(row.quantity) - Number(row.reserved),
  }));
}

export async function getBalance(
  orgId: string,
  key: { productId: string; variantId: string | null; warehouseId: string; locationId: string | null; lot: string },
) {
  const rows = await db.select().from(stockBalances).where(and(
    eq(stockBalances.orgId, orgId),
    eq(stockBalances.productId, key.productId),
    key.variantId ? eq(stockBalances.variantId, key.variantId) : isNull(stockBalances.variantId),
    eq(stockBalances.warehouseId, key.warehouseId),
    key.locationId ? eq(stockBalances.locationId, key.locationId) : isNull(stockBalances.locationId),
    eq(stockBalances.lot, key.lot),
  )).limit(1);
  const row = rows[0];
  return row ? { ...row, available: Number(row.quantity) - Number(row.reserved) } : null;
}
