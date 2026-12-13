import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MovementForm } from "@/components/movement-form";
import { requireUser } from "@/lib/auth/require-user";
import { getBalances } from "@/modules/movements/balances";
import { getMovements } from "@/modules/movements/service";
import { listProducts } from "@/modules/catalog/service";
import { listWarehouses } from "@/modules/warehouses/warehouses";
import { SkeletonTable, SkeletonText } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

async function MovementsHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Operaciones</p>
        <h1>Movimientos y kardex</h1>
      </div>
    </header>
  );
}

async function MovementFormSection({ orgId }: { orgId: string }) {
  const [products, warehouses] = await Promise.all([
    listProducts(orgId, { pageSize: 100 }),
    listWarehouses(orgId),
  ]);

  return (
    <MovementForm
      products={products.rows.map((product) => ({ id: product.id, name: product.name, sku: product.sku }))}
      warehouses={warehouses.map((warehouse) => ({ id: warehouse.id, name: warehouse.name }))}
    />
  );
}

async function BalancesSection({ orgId }: { orgId: string }) {
  const balances = await getBalances(orgId);

  return (
    <section className="card" aria-labelledby="balances-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Stock actual</p>
          <h2 id="balances-title">Saldos actuales</h2>
        </div>
      </div>
      <div className="table-wrapper" role="region" aria-labelledby="balances-title" tabIndex={0}>
        <table>
          <caption>Stock por producto, almacén y lote</caption>
          <thead>
            <tr>
              <th scope="col">Producto</th><th scope="col">Almacén</th><th scope="col">Lote</th>
              <th scope="col">Cantidad</th><th scope="col">Reservado</th><th scope="col">Disponible</th>
              <th scope="col">Costo medio</th>
            </tr>
          </thead>
          <tbody>
            {balances.length === 0 ? (
              <tr><td colSpan={7} className="empty-cell">Todavía no hay saldos.</td></tr>
            ) : balances.map((balance) => (
              <tr key={balance.id}>
                <th scope="row" data-label="Producto">{balance.productId}</th>
                <td data-label="Almacén">{balance.warehouseId}</td>
                <td data-label="Lote">{balance.lot || "—"}</td>
                <td data-label="Cantidad">{balance.quantity}</td>
                <td data-label="Reservado">{balance.reserved}</td>
                <td data-label="Disponible">{balance.available}</td>
                <td data-label="Costo medio">{balance.avgCost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

async function KardexFilters({ params, orgId }: { params: { productId?: string; warehouseId?: string; from?: string; to?: string }; orgId: string }) {
  const [products, warehouses] = await Promise.all([
    listProducts(orgId, { pageSize: 100 }),
    listWarehouses(orgId),
  ]);

  return (
    <search>
      <form action="/movements" method="get" className="actions">
        <div className="field">
          <label htmlFor="kardex-product">Producto</label>
          <select id="kardex-product" name="productId" defaultValue={params.productId ?? ""}>
            <option value="">Todos</option>
            {products.rows.map((product) => (
              <option key={product.id} value={product.id}>{product.sku} · {product.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="kardex-warehouse">Almacén</label>
          <select id="kardex-warehouse" name="warehouseId" defaultValue={params.warehouseId ?? ""}>
            <option value="">Todos</option>
            {warehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="kardex-from">Desde</label>
          <input id="kardex-from" name="from" type="date" defaultValue={params.from ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="kardex-to">Hasta</label>
          <input id="kardex-to" name="to" type="date" defaultValue={params.to ?? ""} />
        </div>
        <button type="submit" className="btn btn-primary">
          <span aria-hidden="true">🔍</span> Filtrar
        </button>
      </form>
    </search>
  );
}

async function KardexTable({ orgId, params, page }: { orgId: string; params: { productId?: string; warehouseId?: string; from?: string; to?: string }; page: number }) {
  const movements = await getMovements(orgId, {
    productId: params.productId,
    warehouseId: params.warehouseId,
    from: params.from,
    to: params.to,
    page,
  });

  return (
    <>
      <div className="table-wrapper" role="region" aria-labelledby="kardex-title" tabIndex={0}>
        <table>
          <caption>Movimientos registrados</caption>
          <thead>
            <tr>
              <th scope="col">Fecha</th><th scope="col">Tipo</th><th scope="col">Producto</th>
              <th scope="col">Almacén</th><th scope="col">Cantidad</th><th scope="col">Costo</th><th scope="col">Lote / serie</th>
            </tr>
          </thead>
          <tbody>
            {movements.rows.length === 0 ? (
              <tr><td colSpan={7} className="empty-cell">No hay movimientos con estos filtros.</td></tr>
            ) : movements.rows.map((movement) => (
              <tr key={movement.id}>
                <th scope="row" data-label="Fecha">{movement.createdAt.toISOString().slice(0, 19).replace("T", " ")}</th>
                <td data-label="Tipo">{movement.type}</td>
                <td data-label="Producto">{movement.productId}</td>
                <td data-label="Almacén">{movement.warehouseId}</td>
                <td data-label="Cantidad">{movement.quantity}</td>
                <td data-label="Costo">{movement.unitCost}</td>
                <td data-label="Lote / serie">{movement.lot || movement.serialNumber || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav aria-label="Paginación del kardex" className="actions">
        {page > 1 && <Link href={`/movements?page=${page - 1}`} className="btn btn-secondary">Anterior</Link>}
        <span className="pagination-info">Página {page} de {Math.max(1, Math.ceil(movements.total / movements.pageSize))}</span>
        {page * movements.pageSize < movements.total && <Link href={`/movements?page=${page + 1}`} className="btn btn-secondary">Siguiente</Link>}
      </nav>
    </>
  );
}

export default async function MovementsPage({
  searchParams,
}: { searchParams: Promise<{ productId?: string; warehouseId?: string; from?: string; to?: string; page?: string }> }) {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  return (
    <section className="stack">
      <MovementsHeader />

      <Suspense fallback={<SkeletonText lines={2} />}>
        <MovementFormSection orgId={orgId} />
      </Suspense>

      <Suspense fallback={<SkeletonTable rows={3} columns={7} />}>
        <BalancesSection orgId={orgId} />
      </Suspense>

      <section className="stack" aria-labelledby="kardex-title">
        <h2 id="kardex-title">Kardex</h2>
        <Suspense fallback={<SkeletonText lines={2} />}>
          <KardexFilters params={params} orgId={orgId} />
        </Suspense>
        <Suspense fallback={<SkeletonTable rows={10} columns={7} />}>
          <KardexTable orgId={orgId} params={params} page={page} />
        </Suspense>
      </section>
    </section>
  );
}