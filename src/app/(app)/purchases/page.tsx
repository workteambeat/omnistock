import { Suspense } from "react";
import { redirect } from "next/navigation";
import { OrderForm, ActionButton, type TradingOption } from "@/components/trading-forms";
import { requireUser } from "@/lib/auth/require-user";
import { listProducts } from "@/modules/catalog/service";
import { getPurchaseOrder, listPurchaseOrders } from "@/modules/purchasing/orders";
import { listPartners } from "@/modules/purchasing/partners";
import { listWarehouses } from "@/modules/warehouses/warehouses";
import { SkeletonTable, SkeletonText } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

async function PurchasesHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Comercial</p>
        <h1>Compras</h1>
      </div>
    </header>
  );
}

async function PurchaseForm({ orgId }: { orgId: string }) {
  const [suppliers, warehouses, products] = await Promise.all([
    listPartners(orgId, "supplier"),
    listWarehouses(orgId),
    listProducts(orgId, { pageSize: 100 }),
  ]);

  return (
    <OrderForm
      mode="purchases"
      partners={suppliers.map((p): TradingOption => ({ id: p.id, label: p.name }))}
      warehouses={warehouses.map((w): TradingOption => ({ id: w.id, label: w.name }))}
      products={products.rows.map((p): TradingOption => ({ id: p.id, label: `${p.sku} · ${p.name}` }))}
    />
  );
}

async function PurchaseOrdersTable({ orgId }: { orgId: string }) {
  const orders = await listPurchaseOrders(orgId);
  const details = await Promise.all(orders.map((order) => getPurchaseOrder(orgId, order.id)));

  return (
    <section className="card" aria-labelledby="purchase-orders-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Gestión</p>
          <h2 id="purchase-orders-title">Órdenes de compra</h2>
        </div>
      </div>
      <div className="table-wrapper" role="region" aria-labelledby="purchase-orders-title" tabIndex={0}>
        <table>
          <caption>Órdenes registradas</caption>
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Estado</th>
              <th scope="col">Líneas</th>
              <th scope="col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr><td colSpan={4} className="empty-cell">No hay órdenes.</td></tr>
            ) : orders.map((order, index) => {
              const items = details[index]?.items ?? [];
              const receipt = items.map((item) => ({ itemId: item.id, quantity: Number(item.quantity) - Number(item.received) })).filter((item) => item.quantity > 0);
              return (
                <tr key={order.id}>
                  <th scope="row" data-label="Número">{order.number}</th>
                  <td data-label="Estado">
                    <span className={`badge badge-${order.status === "received" ? "success" : order.status === "cancelled" ? "danger" : "warning"}`}>
                      {order.status}
                    </span>
                  </td>
                  <td data-label="Líneas">{items.length}</td>
                  <td data-label="Acciones">
                    <div className="actions">
                      {order.status === "draft" && <ActionButton endpoint={`/api/purchases/${order.id}`} method="PATCH" body={{ status: "ordered" }} label="Activar" />}
                      {order.status === "ordered" && receipt.length > 0 && <ActionButton endpoint={`/api/purchases/${order.id}/receive`} body={{ items: receipt }} label="Recibir todo" />}
                      {(order.status === "received" || order.status === "cancelled") ? "—" : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function PurchasesPage() {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  return (
    <section className="stack">
      <PurchasesHeader />

      <Suspense fallback={<SkeletonText lines={2} />}>
        <PurchaseForm orgId={orgId} />
      </Suspense>

      <Suspense fallback={<SkeletonTable rows={5} columns={4} />}>
        <PurchaseOrdersTable orgId={orgId} />
      </Suspense>
    </section>
  );
}