import { describe, expect, it } from "vitest";
import { applyMovement } from "@/modules/movements/service";
import { createOrg, createProductRow, createWarehouseRow } from "./helpers";

describe("minimal stock test", () => {
  it("should work", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId, { cost: "10" });
    const warehouseId = await createWarehouseRow(orgId);
    
    const result = await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 10, unitCost: 10,
    });
    expect("row" in result).toBe(true);
  });
});
