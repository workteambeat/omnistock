import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CountLines, CountSessionForm, type CountLineView } from "@/components/count-session";
import { requireUser } from "@/lib/auth/require-user";
import { getCountSession, listCountSessions } from "@/modules/counts/service";
import { listProducts } from "@/modules/catalog/service";
import { listWarehouses } from "@/modules/warehouses/warehouses";
import { SkeletonTable, SkeletonText } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

async function CountsHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Auditoría</p>
        <h1>Conteos de inventario</h1>
      </div>
    </header>
  );
}

async function CountSessionFormSection({ orgId }: { orgId: string }) {
  const warehouses = await listWarehouses(orgId);
  return <CountSessionForm warehouses={warehouses} />;
}

async function CountSessionsList({ orgId }: { orgId: string }) {
  const [sessions, warehouses, products] = await Promise.all([
    listCountSessions(orgId),
    listWarehouses(orgId),
    listProducts(orgId, { pageSize: 100 }),
  ]);
  const productNames = new Map(products.rows.map((product) => [product.id, `${product.sku} · ${product.name}`]));
  const warehouseNames = new Map(warehouses.map((warehouse) => [warehouse.id, warehouse.name]));
  const details = await Promise.all(sessions.map((item) => getCountSession(orgId, item.id)));

  return (
    <section className="stack" aria-labelledby="count-sessions-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Historial</p>
          <h2 id="count-sessions-title">Sesiones</h2>
        </div>
        <Badge tone="info">{sessions.filter((s) => s.status === "open").length} abiertas</Badge>
      </div>
      {sessions.length === 0 ? (
        <div className="empty-state">
          <p>No hay sesiones de conteo.</p>
        </div>
      ) : sessions.map((item, index) => {
        const lines: CountLineView[] = (details[index]?.lines ?? []).map((line) => ({
          id: line.id,
          label: productNames.get(line.productId) ?? line.productId,
          expected: line.expected,
          counted: line.counted,
        }));
        return (
          <article key={item.id} className="card">
            <div className="card-header">
              <div>
                <h3>{warehouseNames.get(item.warehouseId) ?? item.warehouseId}</h3>
                <Badge tone={item.status === "open" ? "warning" : "success"}>{item.status}</Badge>
              </div>
              {item.status === "open" ? (
                <Badge tone="warning">En progreso</Badge>
              ) : (
                <span className="text-muted">
                  Aprobada el {item.approvedAt?.toISOString().slice(0, 16).replace("T", " ")}
                </span>
              )}
            </div>
            {item.status === "open"
              ? <CountLines sessionId={item.id} lines={lines} />
              : <p className="text-muted">{lines.length} líneas contadas</p>}
          </article>
        );
      })}
    </section>
  );
}

export default async function CountsPage() {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  return (
    <section className="stack">
      <CountsHeader />

      <Suspense fallback={<SkeletonText lines={2} />}>
        <CountSessionFormSection orgId={orgId} />
      </Suspense>

      <Suspense fallback={<SkeletonTable rows={3} columns={3} />}>
        <CountSessionsList orgId={orgId} />
      </Suspense>
    </section>
  );
}