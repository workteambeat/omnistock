import { describe, expect, it } from "vitest";
import { applyMovement, getMovements } from "@/modules/movements/service";
import { createOrg, createProductRow, createWarehouseRow } from "./helpers";

describe("aislamiento de movimientos por organización", () => {
  it("no permite referenciar productos ni almacenes de otra organización", async () => {
    const orgA = await createOrg();
    const orgB = await createOrg();
    const productA = await createProductRow(orgA);
    const warehouseA = await createWarehouseRow(orgA);
    const warehouseB = await createWarehouseRow(orgB);
    const productB = await createProductRow(orgB);

    const foreignProduct = await applyMovement(orgB, null, {
      type: "purchase", productId: productA, warehouseId: warehouseB, quantity: 1, unitCost: 1,
    });
    expect("error" in foreignProduct && foreignProduct.error).toBe("Producto no encontrado");

    const foreignWarehouse = await applyMovement(orgB, null, {
      type: "purchase", productId: productB, warehouseId: warehouseA, quantity: 1, unitCost: 1,
    });
    expect("error" in foreignWarehouse && foreignWarehouse.error).toBe("Almacén no encontrado");

    expect((await getMovements(orgB)).total).toBe(0);
    const own = await applyMovement(orgA, null, {
      type: "purchase", productId: productA, warehouseId: warehouseA, quantity: 1, unitCost: 1,
    });
    expect("row" in own).toBe(true);
    expect((await getMovements(orgA)).total).toBe(1);
    expect((await getMovements(orgB)).total).toBe(0);
  });
});
