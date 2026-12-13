import { describe, expect, it } from "vitest";
import { selectBatches } from "@/modules/movements/valuation";
import { applyMovement } from "@/modules/movements/service";
import { createOrg, createProductRow, createWarehouseRow } from "./helpers";

describe("selección FEFO de lotes", () => {
  it("elige primero el lote con vencimiento más cercano", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId, { trackLot: true, trackExpiry: true });
    const warehouseId = await createWarehouseRow(orgId);
    await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 2, unitCost: 1,
      lot: "TARDIO", expiryDate: "2031-01-01",
    });
    await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 2, unitCost: 1,
      lot: "PRONTO", expiryDate: "2029-01-01",
    });

    const selection = await selectBatches(orgId, { productId, warehouseId, quantity: 3 });
    expect(Array.isArray(selection)).toBe(true);
    if (!Array.isArray(selection)) return;
    expect(selection.map((batch) => batch.lot)).toEqual(["PRONTO", "TARDIO"]);
    expect(selection.map((batch) => batch.take)).toEqual([2, 1]);
  });
});
