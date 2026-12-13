import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { getBalance, getBalances } from "@/modules/movements/balances";
import { applyMovement, getMovements } from "@/modules/movements/service";
import { createOrg, createProductRow, createWarehouseRow } from "./helpers";

describe("movimientos de stock", () => {
  it("calcula costo promedio ponderado y descuenta salidas", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId, { cost: "10" });
    const warehouseId = await createWarehouseRow(orgId);
    const key = { productId, variantId: null, warehouseId, locationId: null, lot: "" };

    const first = await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 10, unitCost: 10,
    });
    expect("row" in first).toBe(true);
    const second = await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 10, unitCost: 20,
    });
    expect("row" in second).toBe(true);

    expect(Number((await getBalance(orgId, key))?.quantity)).toBe(20);
    expect(Number((await getBalance(orgId, key))?.avgCost)).toBe(15);

    const out = await applyMovement(orgId, null, {
      type: "sale", productId, warehouseId, quantity: 5, unitCost: 0,
    });
    expect("row" in out).toBe(true);
    const balance = await getBalance(orgId, key);
    expect(Number(balance?.quantity)).toBe(15);
    expect(Number(balance?.avgCost)).toBe(15);
    if (!("row" in out)) return;
    expect(Number(out.row.unitCost)).toBe(15);
    expect((await getMovements(orgId, { productId })).total).toBe(3);
    expect((await getBalances(orgId, { productId }))[0].available).toBe(15);
  });

  it("exige lote, serie y vencimiento cuando el producto los rastrea", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId, { trackLot: true, trackSerial: true, trackExpiry: true });
    const warehouseId = await createWarehouseRow(orgId);
    const noTracking = await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 1, unitCost: 1,
    });
    expect("error" in noTracking && noTracking.error).toBe("El producto requiere lote");

    const ok = await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 1, unitCost: 1,
      lot: "L-1", serialNumber: "S-1", expiryDate: "2030-12-31",
    });
    expect("row" in ok).toBe(true);
  });

  it("revierte saldo y movimiento si falla la auditoría", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId);
    const warehouseId = await createWarehouseRow(orgId);
    const key = { productId, variantId: null, warehouseId, locationId: null, lot: "" };

    await expect(applyMovement(orgId, randomUUID(), {
      type: "purchase", productId, warehouseId, quantity: 3, unitCost: 2,
    })).rejects.toThrow();
    expect(await getBalance(orgId, key)).toBeNull();
    expect((await getMovements(orgId)).total).toBe(0);
  });
});
