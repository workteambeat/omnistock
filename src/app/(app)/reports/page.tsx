import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { kardexReport } from "@/modules/reports/kardex";
import { stockReport } from "@/modules/reports/stock";
import { listWarehouses } from "@/modules/warehouses/warehouses";
import { SkeletonTable, SkeletonText } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

async function ReportsHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Análisis</p>
        <h1>Reportes</h1>
      </div>
    </header>
  );
}

async function ReportsFilters({ orgId, params }: { orgId: string; params: { warehouseId?: string; from?: string; to?: string } }) {
  const warehouses = await listWarehouses(orgId);
  const query = new URLSearchParams({
    ...(params.warehouseId ? { warehouseId: params.warehouseId } : {}),
    ...(params.from ? { from: params.from } : {}),
    ...(params.to ? { to: params.to } : {}),
  }).toString();

  return (
    <section className="card">
      <search>
        <form action="/reports" method="get" className="actions">
          <div className="field">
            <label htmlFor="report-warehouse">Almacén</label>
            <select id="report-warehouse" name="warehouseId" defaultValue={params.warehouseId ?? ""}>
              <option value="">Todos</option>
              {warehouses.map((warehouse) => (
                <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="report-from">Desde</label>
            <input id="report-from" name="from" type="date" defaultValue={params.from ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="report-to">Hasta</label>
            <input id="report-to" name="to" type="date" defaultValue={params.to ?? ""} />
          </div>
          <button type="submit" className="btn btn-primary">Filtrar</button>
        </form>
      </search>
      <div className="actions" style={{ marginTop: "1rem" }}>
        <a href={`/api/reports/stock?${query}`} download="existencias.csv" className="btn btn-secondary">
          📥 Descargar existencias (CSV)
        </a>
        <a href={`/api/reports/kardex?${query}`} download="kardex.csv" className="btn btn-secondary">
          📥 Descargar kardex (CSV)
        </a>
      </div>
    </section>
  );
}

async function StockReportTable({ orgId, warehouseId }: { orgId: string; warehouseId?: string }) {
  const stock = await stockReport(orgId, { warehouseId });

  return (
    <section className="card" aria-labelledby="stock-report-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Inventario</p>
          <h2 id="stock-report-title">Existencias</h2>
        </div>
      </div>
      <div className="table-wrapper" role="region" aria-labelledby="stock-report-title" tabIndex={0}>
        <table>
          <caption>Valoración por producto y almacén</caption>
          <thead>
            <tr>
              <th scope="col">SKU</th>
              <th scope="col">Producto</th>
              <th scope="col">Almacén</th>
              <th scope="col">Disponible</th>
              <th scope="col">Valor</th>
            </tr>
          </thead>
          <tbody>
            {stock.length === 0 ? (
              <tr><td colSpan={5} className="empty-cell">Sin existencias.</td></tr>
            ) : stock.map((row, index) => (
              <tr key={`${row.sku}-${row.warehouse}-${row.lot}-${index}`}>
                <th scope="row" data-label="SKU">{row.sku}</th>
                <td data-label="Producto">{row.product}</td>
                <td data-label="Almacén">{row.warehouse}</td>
                <td data-label="Disponible">{row.available}</td>
                <td data-label="Valor">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

async function KardexReportTable({ orgId, params }: { orgId: string; params: { warehouseId?: string; from?: string; to?: string } }) {
  const kardex = await kardexReport(orgId, { warehouseId: params.warehouseId, from: params.from, to: params.to });

  return (
    <section className="card" aria-labelledby="kardex-report-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Trazabilidad</p>
          <h2 id="kardex-report-title">Kardex</h2>
        </div>
      </div>
      <div className="table-wrapper" role="region" aria-labelledby="kardex-report-title" tabIndex={0}>
        <table>
          <caption>Movimientos con filtros aplicados</caption>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Tipo</th>
              <th scope="col">Cantidad</th>
              <th scope="col">Costo</th>
            </tr>
          </thead>
          <tbody>
            {kardex.length === 0 ? (
              <tr><td colSpan={4} className="empty-cell">Sin movimientos.</td></tr>
            ) : kardex.slice(0, 50).map((row, index) => (
              <tr key={`${row.date}-${index}`}>
                <th scope="row" data-label="Fecha">{row.date.slice(0, 16).replace("T", " ")}</th>
                <td data-label="Tipo">{row.type}</td>
                <td data-label="Cantidad">{row.quantity}</td>
                <td data-label="Costo">{row.unitCost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function ReportsPage({
  searchParams,
}: { searchParams: Promise<{ warehouseId?: string; from?: string; to?: string }> }) {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  const params = await searchParams;

  return (
    <section className="stack">
      <ReportsHeader />

      <Suspense fallback={<SkeletonText lines={2} />}>
        <ReportsFilters orgId={orgId} params={params} />
      </Suspense>

      <Suspense fallback={<SkeletonTable rows={5} columns={5} />}>
        <StockReportTable orgId={orgId} warehouseId={params.warehouseId} />
      </Suspense>

      <Suspense fallback={<SkeletonTable rows={5} columns={4} />}>
        <KardexReportTable orgId={orgId} params={params} />
      </Suspense>
    </section>
  );
}