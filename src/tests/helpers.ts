import { randomUUID } from "node:crypto";
import { db } from "@/lib/db/client";
import { organizations, products, warehouses } from "@/lib/db/schema";

export async function createOrg(allowNegativeStock = false): Promise<string> {
  const [org] = await db.insert(organizations).values({
    name: `Org ${randomUUID()}`,
    allowNegativeStock,
  }).returning();
  return org.id;
}

export async function createWarehouseRow(orgId: string, code?: string): Promise<string> {
  const [warehouse] = await db.insert(warehouses).values({
    orgId,
    name: `Almacén ${randomUUID().slice(0, 6)}`,
    code: code ?? `WH-${randomUUID().slice(0, 8)}`,
  }).returning();
  return warehouse.id;
}

export async function createProductRow(
  orgId: string,
  options: { trackLot?: boolean; trackSerial?: boolean; trackExpiry?: boolean; cost?: string; minStock?: string; reorderPoint?: string } = {},
): Promise<string> {
  const [product] = await db.insert(products).values({
    orgId,
    sku: `SKU-${randomUUID().slice(0, 8)}`,
    name: `Producto ${randomUUID().slice(0, 6)}`,
    cost: options.cost ?? "10",
    trackLot: options.trackLot ?? false,
    trackSerial: options.trackSerial ?? false,
    trackExpiry: options.trackExpiry ?? false,
    minStock: options.minStock ?? "0",
    reorderPoint: options.reorderPoint ?? "0",
  }).returning();
  return product.id;
}
