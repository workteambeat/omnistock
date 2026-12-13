import { Suspense } from "react";
import { redirect } from "next/navigation";
import { OrderForm, ActionButton, type TradingOption } from "@/components/trading-forms";
import { requireUser } from "@/lib/auth/require-user";
import { listProducts } from "@/modules/catalog/service";
import { getTransfer, listTransfers } from "@/modules/transfers/service";
import { listWarehouses } from "@/modules/warehouses/warehouses";
import { SkeletonTable, SkeletonText } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

async function TransfersHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Logística</p>
        <h1>Transferencias</h1>
      </div>
    </header>
  );
}

async function TransfersForm({ orgId }: { orgId: string }) {
  const [warehouses, products] = await Promise.all([
    listWarehouses(orgId),
    listProducts(orgId, { pageSize: 100 }),
  ]);

  return (
    <OrderForm
      mode="transfers"
      partners={[]}
      warehouses={warehouses.map((w): TradingOption => ({ id: w.id, label: w.name }))}
      products={products.rows.map((p): TradingOption => ({ id: p.id, label: `${p.sku} · ${p.name}` }))}
    />
  );
}

async function TransfersTable({ orgId }: { orgId: string }) {
  const transfers = await listTransfers(orgId);
  const warehouses = await listWarehouses(orgId);
  const names = new Map(warehouses.map((warehouse) => [warehouse.id, warehouse.name]));
  const details = await Promise.all(transfers.map((transfer) => getTransfer(orgId, transfer.id)));

  return (
    <section className="card" aria-labelledby="transfers-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Movimientos</p>
          <h2 id="transfers-title">Transferencias registradas</h2>
        </div>
      </div>
      <div className="table-wrapper" role="region" aria-labelledby="transfers-title" tabIndex={0}>
        <table>
          <caption>Transferencias entre almacenes</caption>
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Origen → destino</th>
              <th scope="col">Estado</th>
              <th scope="col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {transfers.length === 0 ? (
              <tr><td colSpan={4} className="empty-cell">No hay transferencias.</td></tr>
            ) : transfers.map((transfer, index) => {
              const items = details[index]?.items ?? [];
              const receipt = items.map((item) => ({ itemId: item.id, quantity: Number(item.quantity) - Number(item.received) })).filter((item) => item.quantity > 0);
              return (
                <tr key={transfer.id}>
                  <th scope="row" data-label="Número">{transfer.number}</th>
                  <td data-label="Origen → destino">{names.get(transfer.fromWarehouseId) ?? "?"} → {names.get(transfer.toWarehouseId) ?? "?"}</td>
                  <td data-label="Estado">
                    <span className={`badge badge-${transfer.status === "received" ? "success" : transfer.status === "cancelled" ? "danger" : "warning"}`}>
                      {transfer.status}
                    </span>
                  </td>
                  <td data-label="Acciones">
                    <div className="actions">
                      {transfer.status === "draft" && <ActionButton endpoint={`/api/transfers/${transfer.id}/send`} label="Enviar" />}
                      {transfer.status === "transit" && receipt.length > 0 && <ActionButton endpoint={`/api/transfers/${transfer.id}/receive`} body={{ items: receipt }} label="Recibir todo" />}
                      {(transfer.status === "received" || transfer.status === "cancelled") ? "—" : null}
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

export default async function TransfersPage() {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  return (
    <section className="stack">
      <TransfersHeader />

      <Suspense fallback={<SkeletonText lines={2} />}>
        <TransfersForm orgId={orgId} />
      </Suspense>

      <Suspense fallback={<SkeletonTable rows={5} columns={4} />}>
        <TransfersTable orgId={orgId} />
      </Suspense>
    </section>
  );
}