import { describe, expect, it } from "vitest";
import { createPurchaseOrder, setPurchaseOrderStatus } from "@/modules/purchasing/orders";
import { createPartner, deletePartner, listPartners, updatePartner } from "@/modules/purchasing/partners";
import { createSalesOrder } from "@/modules/sales/orders";
import { createOrg, createProductRow, createWarehouseRow } from "./helpers";

describe("reglas de socios y estados", () => {
  it("respeta tipo y organización de socios y transiciones de órdenes", async () => {
    const orgA = await createOrg();
    const orgB = await createOrg();
    const supplierResult = await createPartner(orgA, null, { type: "supplier", name: "Proveedor" });
    const customerResult = await createPartner(orgA, null, { type: "customer", name: "Cliente" });
    if (!("row" in supplierResult) || !("row" in customerResult)) throw new Error("No se crearon los socios");
    const supplier = supplierResult.row;
    const customer = customerResult.row;

    expect((await listPartners(orgA, "supplier")).map((row) => row.id)).toEqual([supplier.id]);
    expect(await listPartners(orgB, "supplier")).toEqual([]);
    expect((await updatePartner(orgA, null, supplier.id, { name: "Proveedor 2" }))?.row.name).toBe("Proveedor 2");
    expect(await updatePartner(orgB, null, supplier.id, { name: "Intruso" })).toBeNull();
    expect(await deletePartner(orgB, null, supplier.id)).toBeNull();

    const productId = await createProductRow(orgA);
    const warehouseId = await createWarehouseRow(orgA);
    const purchase = await createPurchaseOrder(orgA, null, {
      warehouseId,
      items: [{ productId, quantity: 1 }],
    });
    if (!("order" in purchase)) throw new Error("No se creó la orden de compra");
    const invalid = await setPurchaseOrderStatus(orgA, null, purchase.order.id, "received");
    expect(invalid && "error" in invalid && invalid.error).toContain("Transición inválida");

    const wrongType = await createSalesOrder(orgA, null, {
      partnerId: supplier.id,
      warehouseId,
      items: [{ productId, quantity: 1 }],
    });
    expect("error" in wrongType && wrongType.error).toBe("Cliente no encontrado");
    const sale = await createSalesOrder(orgA, null, {
      partnerId: customer.id,
      warehouseId,
      items: [{ productId, quantity: 1 }],
    });
    expect("order" in sale).toBe(true);
    expect(await deletePartner(orgA, null, supplier.id)).toEqual({ deleted: true });
  });
});
