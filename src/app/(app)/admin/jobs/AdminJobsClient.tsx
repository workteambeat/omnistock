"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Icon, IconName } from "@/components/ui/icon";

const QUEUE_NAMES = ["reports", "webhooks", "alerts", "emails", "sync"] as const;

const queueLabels: Record<string, { label: string; description: string }> = {
  reports: { label: "Reportes", description: "Generación de PDF/XLSX" },
  webhooks: { label: "Webhooks", description: "Entrega de notificaciones HTTP" },
  alerts: { label: "Alertas", description: "Evaluación y notificaciones" },
  emails: { label: "Emails", description: "Envío de correos" },
  sync: { label: "Sincronización", description: "Sincronización externa" },
};

interface Props {
  session: { user: { role: string }; organization: { locale: string } };
}

export function AdminJobsClient({ session }: Props) {

  return (
    <section className="stack">
      <PageHeader
        eyebrow="Administración"
        title="Panel de Colas"
        description="Monitoreo y gestión de trabajos en segundo plano"
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Estado de las Colas</span>
              <Badge tone="info">5 colas activas</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {QUEUE_NAMES.map((name) => (
              <QueueStatusCard key={name} name={name} />
            ))}
          </CardContent>
        </Card>

        <Card className="md:col-span-2 lg:col-span-3">
          <CardHeader>
            <CardTitle>Acciones Rápidas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <QuickActionCard
                title="Reintentar fallidos"
                description="Reencolar todos los trabajos fallidos"
                icon="chevronUp"
                onClick={() => handleRetryAll()}
              />
              <QuickActionCard
                title="Limpiar completados"
                description="Eliminar trabajos completados antiguos"
                icon="close"
                onClick={() => handleCleanCompleted()}
              />
              <QuickActionCard
                title="Pausar colas"
                description="Detener procesamiento temporal"
                icon="close"
                onClick={() => handlePauseQueues()}
              />
              <QuickActionCard
                title="Ver logs"
                description="Abrir logs de trabajadores"
                icon="scan"
                onClick={() => window.open("/api/admin/logs", "_blank")}
              />
              <QuickActionCard
                title="Métricas Prometheus"
                description="Ver métricas de colas"
                icon="reports"
                onClick={() => window.open("/api/metrics", "_blank")}
              />
              <QuickActionCard
                title="Health Check"
                description="Verificar estado de colas"
                icon="alerts"
                onClick={() => window.open("/api/health", "_blank")}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function QueueStatusCard({ name }: { name: string }) {
  const [counts, setCounts] = useState<{ waiting: number; active: number; completed: number; failed: number }>({
    waiting: 0,
    active: 0,
    completed: 0,
    failed: 0,
  });

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const response = await fetch(`/api/admin/queues/${name}/counts`);
        if (response.ok) {
          const data = await response.json();
          setCounts(data);
        }
      } catch {
        // Silently fail
      }
    };

    fetchCounts();
    const interval = setInterval(fetchCounts, 5000);
    return () => clearInterval(interval);
  }, [name]);

  const info = queueLabels[name];

  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="font-medium">{info.label}</h4>
          <p className="text-sm text-muted-foreground">{info.description}</p>
        </div>
        <Badge tone={counts.active > 0 ? "warning" : "neutral"}>
          {counts.active > 0 ? "Procesando" : "Inactivo"}
        </Badge>
      </div>
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="p-2 bg-muted rounded">
          <div className="text-2xl font-bold text-blue-600">{counts.waiting}</div>
          <div className="text-xs text-muted-foreground">En cola</div>
        </div>
        <div className="p-2 bg-muted rounded">
          <div className="text-2xl font-bold text-yellow-600">{counts.active}</div>
          <div className="text-xs text-muted-foreground">Activos</div>
        </div>
        <div className="p-2 bg-muted rounded">
          <div className="text-2xl font-bold text-green-600">{counts.completed}</div>
          <div className="text-xs text-muted-foreground">Completados</div>
        </div>
        <div className="p-2 bg-muted rounded">
          <div className="text-2xl font-bold text-red-600">{counts.failed}</div>
          <div className="text-xs text-muted-foreground">Fallidos</div>
        </div>
      </div>
    </div>
  );
}

function QuickActionCard({
  title,
  description,
  icon,
  onClick,
}: {
  title: string;
  description: string;
  icon: IconName;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="p-4 border rounded-lg hover:bg-muted/50 transition-colors text-left"
    >
      <div className="flex items-start gap-3">
        <Icon name={icon} size={24} className="text-primary mt-0.5" />
        <div>
          <h4 className="font-medium">{title}</h4>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
    </button>
  );
}

async function handleRetryAll() {
  try {
    for (const name of QUEUE_NAMES) {
      await fetch(`/api/admin/queues/${name}/retry-failed`, { method: "POST" });
    }
    alert("Trabajos fallidos reencolados");
  } catch {
    alert("Error al reintentar");
  }
}

async function handleCleanCompleted() {
  if (!confirm("¿Eliminar trabajos completados mayores a 24h?")) return;
  try {
    for (const name of QUEUE_NAMES) {
      await fetch(`/api/admin/queues/${name}/clean-completed`, { method: "POST" });
    }
    alert("Trabajos completados limpiados");
  } catch {
    alert("Error al limpiar");
  }
}

async function handlePauseQueues() {
  alert("Funcionalidad de pausa por implementar");
}