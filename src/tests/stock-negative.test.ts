import { describe, expect, it } from "vitest";
import { getBalance } from "@/modules/movements/balances";
import { applyMovement, releaseReservation, reserveStock } from "@/modules/movements/service";
import { createOrg, createProductRow, createWarehouseRow } from "./helpers";

describe("reglas de no negatividad y reservas", () => {
  it("rechaza salidas sin stock y permite saldos negativos configurados", async () => {
    const strict = await createOrg();
    const productId = await createProductRow(strict);
    const warehouseId = await createWarehouseRow(strict);
    const key = { productId, variantId: null, warehouseId, locationId: null, lot: "" };

    const failed = await applyMovement(strict, null, {
      type: "sale", productId, warehouseId, quantity: 1, unitCost: 0,
    });
    expect("error" in failed && failed.error).toBe("Stock insuficiente");
    expect(await getBalance(strict, key)).toBeNull();

    const permissive = await createOrg(true);
    const otherProduct = await createProductRow(permissive);
    const otherWarehouse = await createWarehouseRow(permissive);
    const allowed = await applyMovement(permissive, null, {
      type: "sale", productId: otherProduct, warehouseId: otherWarehouse, quantity: 2, unitCost: 3,
    });
    expect("row" in allowed).toBe(true);
    const balance = await getBalance(permissive, {
      productId: otherProduct, variantId: null, warehouseId: otherWarehouse, locationId: null, lot: "",
    });
    expect(Number(balance?.quantity)).toBe(-2);
  });

  it("reserva stock disponible y libera la reserva", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId);
    const warehouseId = await createWarehouseRow(orgId);
    const key = { productId, variantId: null, warehouseId, locationId: null, lot: "" };
    await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 5, unitCost: 4,
    });

    expect(await reserveStock(orgId, null, { ...key, quantity: 4 })).toEqual({ ok: true });
    const denied = await reserveStock(orgId, null, { ...key, quantity: 2 });
    expect("error" in denied && denied.error).toBe("Stock disponible insuficiente");
    expect((await getBalance(orgId, key))?.available).toBe(1);

    expect(await releaseReservation(orgId, null, { ...key, quantity: 4 })).toEqual({ ok: true });
    expect((await getBalance(orgId, key))?.available).toBe(5);

    const sold = await applyMovement(orgId, null, {
      type: "sale", productId, warehouseId, quantity: 2, unitCost: 0, releaseReservation: true,
    });
    expect("row" in sold).toBe(true);
    expect(Number((await getBalance(orgId, key))?.reserved)).toBe(0);
  });

  it("permite solo una de dos salidas concurrentes que agotan el saldo", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId);
    const warehouseId = await createWarehouseRow(orgId);
    const key = { productId, variantId: null, warehouseId, locationId: null, lot: "" };
    await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 5, unitCost: 1,
    });

    const results = await Promise.allSettled([3, 3].map((quantity) => applyMovement(orgId, null, {
      type: "sale", productId, warehouseId, quantity, unitCost: 0,
    })));
    const accepted = results.filter((result) => result.status === "fulfilled" && "row" in result.value);
    expect(accepted).toHaveLength(1);
    expect(Number((await getBalance(orgId, key))?.quantity)).toBe(2);
  });
});
