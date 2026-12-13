import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { movements, warehouses } from "@/lib/db/schema";
import { logAudit } from "../audit/service";

export type WarehouseInput = { name: string; code: string };

function duplicateCode(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "23505";
}

export async function listWarehouses(orgId: string) {
  return db.select().from(warehouses).where(eq(warehouses.orgId, orgId)).orderBy(asc(warehouses.name));
}

export async function getWarehouse(orgId: string, id: string) {
  const rows = await db.select().from(warehouses)
    .where(and(eq(warehouses.id, id), eq(warehouses.orgId, orgId))).limit(1);
  return rows[0] ?? null;
}

export async function createWarehouse(orgId: string, actorId: string | null, input: WarehouseInput) {
  const existing = await db.select({ id: warehouses.id }).from(warehouses)
    .where(and(eq(warehouses.orgId, orgId), eq(warehouses.code, input.code))).limit(1);
  if (existing.length > 0) return { error: "Código duplicado" as const };

  try {
    return await db.transaction(async (tx) => {
      const [row] = await tx.insert(warehouses).values({ orgId, ...input }).returning();
      await logAudit(tx, orgId, actorId, "warehouse.create", "warehouse", row.id, null, row);
      return { row };
    });
  } catch (error) {
    if (duplicateCode(error)) return { error: "Código duplicado" as const };
    throw error;
  }
}

export async function updateWarehouse(
  orgId: string, actorId: string | null, id: string, patch: Partial<WarehouseInput>,
) {
  const current = await getWarehouse(orgId, id);
  if (!current) return null;
  if (patch.code && patch.code !== current.code) {
    const existing = await db.select({ id: warehouses.id }).from(warehouses)
      .where(and(eq(warehouses.orgId, orgId), eq(warehouses.code, patch.code))).limit(1);
    if (existing.length > 0) return { error: "Código duplicado" as const };
  }
  const [row] = await db.update(warehouses).set(patch)
    .where(and(eq(warehouses.id, id), eq(warehouses.orgId, orgId))).returning();
  await logAudit(db, orgId, actorId, "warehouse.update", "warehouse", id, current, row);
  return { row };
}

export async function deleteWarehouse(orgId: string, actorId: string | null, id: string) {
  const current = await getWarehouse(orgId, id);
  if (!current) return null;
  const used = await db.select({ id: movements.id }).from(movements)
    .where(and(eq(movements.orgId, orgId), eq(movements.warehouseId, id))).limit(1);
  if (used.length > 0) return { error: "El almacén tiene movimientos registrados" as const };

  await db.transaction(async (tx) => {
    await tx.delete(warehouses).where(and(eq(warehouses.id, id), eq(warehouses.orgId, orgId)));
    await logAudit(tx, orgId, actorId, "warehouse.delete", "warehouse", id, current, null);
  });
  return { deleted: true as const };
}
