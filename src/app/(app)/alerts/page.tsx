import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ActionButton } from "@/components/trading-forms";
import { listAlerts } from "@/modules/alerts/service";
import { requireUser } from "@/lib/auth/require-user";
import { SkeletonTable } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

async function AlertsHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Monitoreo</p>
        <h1>Alertas</h1>
      </div>
    </header>
  );
}

async function AlertsTable({ orgId }: { orgId: string }) {
  const alerts = await listAlerts(orgId);

  const getAlertTypeBadge = (type: string) => {
    const variants: Record<string, "warning" | "danger" | "info" | "success"> = {
      out_of_stock: "danger",
      low_stock: "warning",
      replenishment: "info",
      expiring: "warning",
      expired: "danger",
    };
    return variants[type] ?? "info";
  };

  const getAlertTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      out_of_stock: "Sin stock",
      low_stock: "Stock bajo",
      replenishment: "Reposición",
      expiring: "Por vencer",
      expired: "Vencido",
    };
    return labels[type] ?? type;
  };

  return (
    <section className="card" aria-labelledby="alerts-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Gestión</p>
          <h2 id="alerts-title">Alertas activas e históricas</h2>
        </div>
        <Badge tone="warning">{alerts.filter((a) => !a.acknowledged).length} activas</Badge>
      </div>
      <div className="table-wrapper" role="region" aria-labelledby="alerts-title" tabIndex={0}>
        <table>
          <caption>Alertas activas e históricas</caption>
          <thead>
            <tr>
              <th scope="col">Tipo</th>
              <th scope="col">Mensaje</th>
              <th scope="col">Estado</th>
              <th scope="col">Acción</th>
            </tr>
          </thead>
          <tbody>
            {alerts.length === 0 ? (
              <tr><td colSpan={4} className="empty-cell">No hay alertas.</td></tr>
            ) : alerts.map((alert) => (
              <tr key={alert.id} className={!alert.acknowledged ? "unread" : ""}>
                <th scope="row" data-label="Tipo">
                  <Badge tone={getAlertTypeBadge(alert.type)}>{getAlertTypeLabel(alert.type)}</Badge>
                </th>
                <td data-label="Mensaje">{alert.message}</td>
                <td data-label="Estado">
                  <Badge tone={alert.acknowledged ? "neutral" : "warning"}>
                    {alert.acknowledged ? "Reconocida" : "Activa"}
                  </Badge>
                </td>
                <td data-label="Acción">
                  {alert.acknowledged ? "—" : (
                    <ActionButton endpoint={`/api/alerts/${alert.id}/acknowledge`} method="PATCH" label="Reconocer" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function AlertsPage() {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  return (
    <section className="stack">
      <AlertsHeader />

      <Suspense fallback={<SkeletonTable rows={5} columns={4} />}>
        <AlertsTable orgId={orgId} />
      </Suspense>
    </section>
  );
}