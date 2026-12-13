import { describe, expect, it } from "vitest";
import { acknowledgeAlert, evaluateAlerts, listAlerts } from "@/modules/alerts/service";
import { applyMovement } from "@/modules/movements/service";
import { createOrg, createProductRow, createWarehouseRow } from "./helpers";

describe("alertas de inventario", () => {
  it("detecta stock bajo, reposición y vencimientos, y evita duplicados", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId, {
      minStock: "10",
      reorderPoint: "5",
      trackLot: true,
      trackExpiry: true,
    });
    const warehouseId = await createWarehouseRow(orgId);
    await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 3, unitCost: 1,
      lot: "VENCE", expiryDate: "2020-01-01",
    });

    const first = await evaluateAlerts(orgId);
    expect(first.map((alert) => alert.type)).toEqual(expect.arrayContaining(["low_stock", "replenishment", "expired"]));
    expect(first.find((alert) => alert.type === "replenishment")?.message).toContain("reponer 2");
    expect(await evaluateAlerts(orgId)).toEqual([]);

    const active = await listAlerts(orgId, { acknowledged: false });
    const acknowledged = await acknowledgeAlert(orgId, active.find((alert) => alert.type === "low_stock")!.id);
    expect(acknowledged?.acknowledged).toBe(true);
    expect((await listAlerts(orgId, { acknowledged: false })).some((alert) => alert.type === "low_stock")).toBe(false);
  });
});
