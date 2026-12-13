import { describe, expect, it } from "vitest";
import { getAuditLogs } from "@/modules/audit/service";
import { approveCount, createCountSession, getCountSession, recordCount } from "@/modules/counts/service";
import { getBalance } from "@/modules/movements/balances";
import { applyMovement, getMovements } from "@/modules/movements/service";
import { createOrg, createProductRow, createWarehouseRow } from "./helpers";

describe("conteos y ajustes", () => {
  it("cierra un conteo aprobado y genera el ajuste en el kardex", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId);
    const warehouseId = await createWarehouseRow(orgId);
    const key = { productId, variantId: null, warehouseId, locationId: null, lot: "" };
    await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 5, unitCost: 2,
    });

    const created = await createCountSession(orgId, null, { warehouseId });
    if (!("session" in created)) throw new Error("No se creó la sesión");
    expect(created.lines[0].expected).toBe("5.0000");

    const recorded = await recordCount(orgId, null, created.session.id, created.lines[0].id, 3);
    expect("line" in recorded).toBe(true);
    const approved = await approveCount(orgId, null, created.session.id);
    if (!("session" in approved) || !approved.session) throw new Error("No se aprobó la sesión");
    expect(approved.session.status).toBe("closed");
    expect(approved.adjustments).toBe(1);

    expect(Number((await getBalance(orgId, key))?.quantity)).toBe(3);
    expect((await getMovements(orgId, { productId })).total).toBe(2);
    expect((await getCountSession(orgId, created.session.id))?.session.status).toBe("closed");
    expect((await getAuditLogs(orgId, { entity: "count_session" })).length).toBeGreaterThanOrEqual(2);
  });
});
