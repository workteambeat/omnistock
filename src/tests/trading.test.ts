import { describe, expect, it } from "vitest";
import { getBalance } from "@/modules/movements/balances";
import { applyMovement, getMovements } from "@/modules/movements/service";
import { createPartner } from "@/modules/purchasing/partners";
import { createPurchaseOrder, getPurchaseOrder, setPurchaseOrderStatus } from "@/modules/purchasing/orders";
import { receivePurchaseOrder } from "@/modules/purchasing/receive";
import { createSalesOrder } from "@/modules/sales/orders";
import { dispatchSalesOrder } from "@/modules/sales/dispatch";
import { reserveSalesOrder } from "@/modules/sales/reserve";
import { createTransfer, getTransfer, receiveTransfer, sendTransfer } from "@/modules/transfers/service";
import { createOrg, createProductRow, createWarehouseRow } from "./helpers";

function key(productId: string, warehouseId: string) {
  return { productId, variantId: null, warehouseId, locationId: null, lot: "" };
}

describe("flujos de compra, venta y transferencia", () => {
  it("recibe una orden de compra y genera entradas por lo recibido", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId);
    const warehouseId = await createWarehouseRow(orgId);
    const supplier = await createPartner(orgId, null, { type: "supplier", name: "Proveedor" });
    if (!("row" in supplier)) throw new Error("No se creó el proveedor");

    const created = await createPurchaseOrder(orgId, null, {
      partnerId: supplier.row.id,
      warehouseId,
      items: [{ productId, quantity: 10, unitCost: 7 }],
    });
    if (!("order" in created)) throw new Error("No se creó la orden");
    const activated = await setPurchaseOrderStatus(orgId, null, created.order.id, "ordered");
    expect(activated && "row" in activated).toBe(true);

    const partial = await receivePurchaseOrder(orgId, null, created.order.id, {
      items: [{ itemId: created.items[0].id, quantity: 4 }],
    });
    expect(partial).toEqual({ received: 1, complete: false });
    expect(Number((await getBalance(orgId, key(productId, warehouseId)))?.quantity)).toBe(4);

    const rest = await receivePurchaseOrder(orgId, null, created.order.id, {
      items: [{ itemId: created.items[0].id, quantity: 6 }],
    });
    expect(rest).toEqual({ received: 1, complete: true });
    expect((await getPurchaseOrder(orgId, created.order.id))?.order.status).toBe("received");
    expect(Number((await getBalance(orgId, key(productId, warehouseId)))?.quantity)).toBe(10);
    expect((await getMovements(orgId, { productId })).total).toBe(2);
  });

  it("reserva, despacha y libera la reserva de una orden de venta", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId);
    const warehouseId = await createWarehouseRow(orgId);
    const created = await createSalesOrder(orgId, null, {
      warehouseId,
      items: [{ productId, quantity: 5, unitPrice: 12 }],
    });
    if (!("order" in created)) throw new Error("No se creó la orden");
    expect((await reserveSalesOrder(orgId, null, created.order.id)).error).toBe("Stock disponible insuficiente");

    await getBalance(orgId, key(productId, warehouseId));
    await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId, quantity: 5, unitCost: 4,
    });

    expect(await reserveSalesOrder(orgId, null, created.order.id)).toEqual({ reserved: 1 });
    expect(Number((await getBalance(orgId, key(productId, warehouseId)))?.reserved)).toBe(5);
    expect(await dispatchSalesOrder(orgId, null, created.order.id)).toEqual({ dispatched: 1 });
    const balance = await getBalance(orgId, key(productId, warehouseId));
    expect(Number(balance?.quantity)).toBe(0);
    expect(Number(balance?.reserved)).toBe(0);
  });

  it("mueve stock entre almacenes con transferencia parcial", async () => {
    const orgId = await createOrg();
    const productId = await createProductRow(orgId);
    const from = await createWarehouseRow(orgId);
    const to = await createWarehouseRow(orgId);
    await applyMovement(orgId, null, {
      type: "purchase", productId, warehouseId: from, quantity: 8, unitCost: 3,
    });

    const created = await createTransfer(orgId, null, {
      fromWarehouseId: from, toWarehouseId: to,
      items: [{ productId, quantity: 8 }],
    });
    if (!("transfer" in created)) throw new Error("No se creó la transferencia");
    expect(await sendTransfer(orgId, null, created.transfer.id)).toEqual({ sent: 1 });
    expect(Number((await getBalance(orgId, key(productId, from)))?.quantity)).toBe(0);

    const first = await receiveTransfer(orgId, null, created.transfer.id, {
      items: [{ itemId: created.items[0].id, quantity: 3 }],
    });
    expect(first).toEqual({ received: 1, complete: false });
    expect(Number((await getBalance(orgId, key(productId, to)))?.quantity)).toBe(3);
    await receiveTransfer(orgId, null, created.transfer.id, {
      items: [{ itemId: created.items[0].id, quantity: 5 }],
    });
    expect((await getTransfer(orgId, created.transfer.id))?.transfer.status).toBe("received");
    expect(Number((await getBalance(orgId, key(productId, to)))?.quantity)).toBe(8);
  });
});
