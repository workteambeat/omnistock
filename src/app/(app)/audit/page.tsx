import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { getAuditLogs } from "@/modules/audit/service";

export const dynamic = "force-dynamic";

export default async function AuditPage({
  searchParams,
}: { searchParams: Promise<{ entity?: string }> }) {
  const session = await requireUser();
  if (!session) redirect("/login");
  const { entity } = await searchParams;
  const logs = await getAuditLogs(session.user.orgId, { entity, limit: 200 });

  return (
    <section className="stack">
      <h1>Historial de auditoría</h1>
      <search>
        <form action="/audit" method="get" className="actions">
          <div className="field">
            <label htmlFor="audit-entity">Entidad</label>
            <input id="audit-entity" name="entity" defaultValue={entity ?? ""} placeholder="product, movement, transfer…" />
          </div>
          <button type="submit">Filtrar</button>
        </form>
      </search>
      <div className="table-wrapper" role="region" aria-labelledby="audit-title" tabIndex={0}>
        <table id="audit-title">
          <caption>Eventos registrados</caption>
          <thead><tr><th scope="col">Fecha</th><th scope="col">Acción</th><th scope="col">Entidad</th><th scope="col">Actor</th></tr></thead>
          <tbody>
            {logs.length === 0 ? <tr><td colSpan={4}>No hay eventos.</td></tr> : logs.map((log) => (
              <tr key={log.id}>
                <th scope="row" data-label="Fecha">{log.createdAt.toISOString().slice(0, 19).replace("T", " ")}</th>
                <td data-label="Acción">{log.action}</td>
                <td data-label="Entidad">{log.entity}{log.entityId ? ` · ${log.entityId}` : ""}</td>
                <td data-label="Actor">{log.actorId ?? "sistema"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
