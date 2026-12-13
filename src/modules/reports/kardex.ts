import { getMovements } from "../movements/service";

export async function kardexReport(
  orgId: string,
  filters: { productId?: string; warehouseId?: string; from?: string; to?: string } = {},
) {
  const result = await getMovements(orgId, { ...filters, pageSize: 1000 });
  return result.rows.map((movement) => ({
    date: movement.createdAt.toISOString(),
    type: movement.type,
    productId: movement.productId,
    warehouseId: movement.warehouseId,
    quantity: movement.quantity,
    unitCost: movement.unitCost,
    lot: movement.lot ?? "",
    serialNumber: movement.serialNumber ?? "",
    expiryDate: movement.expiryDate ?? "",
  }));
}
