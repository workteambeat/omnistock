import { Suspense } from "react";
import { redirect } from "next/navigation";
import { OrderForm, ActionButton, type TradingOption } from "@/components/trading-forms";
import { requireUser } from "@/lib/auth/require-user";
import { listProducts } from "@/modules/catalog/service";
import { listPartners } from "@/modules/purchasing/partners";
import { getSalesOrder, listSalesOrders } from "@/modules/sales/orders";
import { listWarehouses } from "@/modules/warehouses/warehouses";
import { SkeletonTable, SkeletonText } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

async function SalesHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Comercial</p>
        <h1>Ventas</h1>
      </div>
    </header>
  );
}

async function SalesForm({ orgId }: { orgId: string }) {
  const [customers, warehouses, products] = await Promise.all([
    listPartners(orgId, "customer"),
    listWarehouses(orgId),
    listProducts(orgId, { pageSize: 100 }),
  ]);

  return (
    <OrderForm
      mode="sales"
      partners={customers.map((p): TradingOption => ({ id: p.id, label: p.name }))}
      warehouses={warehouses.map((w): TradingOption => ({ id: w.id, label: w.name }))}
      products={products.rows.map((p): TradingOption => ({ id: p.id, label: `${p.sku} · ${p.name}` }))}
    />
  );
}

async function SalesOrdersTable({ orgId }: { orgId: string }) {
  const orders = await listSalesOrders(orgId);
  const details = await Promise.all(orders.map((order) => getSalesOrder(orgId, order.id)));

  return (
    <section className="card" aria-labelledby="sales-orders-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Gestión</p>
          <h2 id="sales-orders-title">Órdenes de venta</h2>
        </div>
      </div>
      <div className="table-wrapper" role="region" aria-labelledby="sales-orders-title" tabIndex={0}>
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
            ) : orders.map((order, index) => (
              <tr key={order.id}>
                <th scope="row" data-label="Número">{order.number}</th>
                <td data-label="Estado">
                  <span className={`badge badge-${order.status === "dispatched" ? "success" : order.status === "cancelled" ? "danger" : "warning"}`}>
                    {order.status}
                  </span>
                </td>
                <td data-label="Líneas">{details[index]?.items.length ?? 0}</td>
                <td data-label="Acciones">
                  <div className="actions">
                    {order.status === "draft" && <ActionButton endpoint={`/api/sales/${order.id}/reserve`} label="Reservar" />}
                    {order.status === "confirmed" && <ActionButton endpoint={`/api/sales/${order.id}/dispatch`} label="Despachar" />}
                    {(order.status === "dispatched" || order.status === "cancelled") ? "—" : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function SalesPage() {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  return (
    <section className="stack">
      <SalesHeader />

      <Suspense fallback={<SkeletonText lines={2} />}>
        <SalesForm orgId={orgId} />
      </Suspense>

      <Suspense fallback={<SkeletonTable rows={5} columns={4} />}>
        <SalesOrdersTable orgId={orgId} />
      </Suspense>
    </section>
  );
}