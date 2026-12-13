"use client";

import { Suspense, useState, useEffect } from "react";
import { useDashboardData } from "@/hooks/use-dashboard";
import { useSSE } from "@/hooks/use-sse";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Badge } from "@/components/ui/badge";
import { SkeletonDashboard, SkeletonMetricCard } from "@/components/ui/skeleton";
import { LiveIndicator } from "@/components/ui/live-indicator";
import { isInbound } from "@/modules/movements/schema";
import { TrendChart } from "@/components/trend-chart";
import Link from "next/link";

export const dynamic = "force-dynamic";

function DashboardHeader({ locale, orgName, liveIndicator }: { locale: string; orgName: string; liveIndicator: React.ReactNode }) {
  const today = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <PageHeader
      eyebrow="Centro de control"
      title="Panel"
      description={`Resumen operativo de ${orgName}. Hoy es ${today}.`}
      actions={
        <>
          {liveIndicator}
          <ButtonLink href="/movements">
            <Icon name="plus" size={16} />
            Registrar movimiento
          </ButtonLink>
          <ButtonLink href="/reports" variant="secondary">
            Ver reportes
          </ButtonLink>
        </>
      }
    />
  );
}

function MetricCards({ currency, locale, metrics }: { currency: string; locale: string; metrics: { totalValue: number; skuCount: number; openAlerts: number; movementsCount: number } }) {
  function formatCurrency(value: number): string {
    try {
      return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-ES", {
        style: "currency",
        currency: currency || "EUR",
        maximumFractionDigits: 2,
      }).format(value);
    } catch {
      return value.toFixed(2);
    }
  }

  return (
    <dl className="metric-grid">
      <div className="metric-card">
        <dt>
          <span>Valor del inventario</span>
          <span className="metric-icon" aria-hidden="true"><Icon name="reports" size={16} /></span>
        </dt>
        <dd>
          <span className="metric-value">{formatCurrency(metrics.totalValue)}</span>
          <span className="metric-note">Valorado a costo promedio ponderado.</span>
        </dd>
      </div>
      <div className="metric-card">
        <dt>
          <span>SKUs activos</span>
          <span className="metric-icon" aria-hidden="true"><Icon name="products" size={16} /></span>
        </dt>
        <dd>
          <span className="metric-value">{metrics.skuCount}</span>
          <span className="metric-note">Productos registrados en esta empresa.</span>
        </dd>
      </div>
      <div className="metric-card">
        <dt>
          <span>Alertas abiertas</span>
          <span className="metric-icon" aria-hidden="true"><Icon name="alerts" size={16} /></span>
        </dt>
        <dd>
          <span className="metric-value">{metrics.openAlerts}</span>
          <span className="metric-note">
            {metrics.openAlerts > 0 ? <Badge tone="warning">Requieren atención</Badge> : <Badge tone="success">Todo en orden</Badge>}
          </span>
        </dd>
      </div>
      <div className="metric-card">
        <dt>
          <span>Movimientos · 7 días</span>
          <span className="metric-icon" aria-hidden="true"><Icon name="movements" size={16} /></span>
        </dt>
        <dd>
          <span className="metric-value">{metrics.movementsCount}</span>
          <span className="metric-note">Entradas, salidas y ajustes registrados.</span>
        </dd>
      </div>
    </dl>
  );
}

function TrendChartSection({ trendData }: { trendData: { label: string; value: number }[] }) {
  return <TrendChart data={trendData} />;
}

function RecentMovements({ movements }: { movements: Array<{ id: string; type: string; productName: string; quantity: number; createdAt: string }> }) {
  const movementLabels: Record<string, string> = {
    purchase: "Entrada de compra",
    customer_return: "Devolución de cliente",
    production: "Producción",
    adjustment_in: "Ajuste de entrada",
    sale: "Salida de venta",
    consumption: "Consumo",
    shrinkage: "Merma",
    supplier_return: "Devolución a proveedor",
    adjustment_out: "Ajuste de salida",
  };

  return (
    <section className="card" aria-labelledby="recent-movements-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Trazabilidad</p>
          <h2 id="recent-movements-title">Últimos movimientos</h2>
        </div>
        <Badge tone="neutral">{movements.length} en 7 días</Badge>
      </div>
      {movements.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon" aria-hidden="true"><Icon name="movements" size={22} /></span>
          <p>Todavía no hay movimientos. Registra el primero para empezar a construir tu kardex.</p>
          <ButtonLink href="/movements" size="sm">Registrar movimiento</ButtonLink>
        </div>
      ) : (
        <>
          <ul className="movement-list">
            {movements.slice(0, 5).map((movement) => {
              const inbound = isInbound(movement.type);
              return (
                <li className="movement-row" key={movement.id}>
                  <span className={inbound ? "movement-icon movement-icon--in" : "movement-icon movement-icon--out"} aria-hidden="true">
                    <Icon name="movements" size={16} />
                  </span>
                  <div className="movement-copy">
                    <strong>{movementLabels[movement.type] ?? movement.type}</strong>
                    <span>{movement.productName}</span>
                    <span>{movement.createdAt.slice(0, 16).replace("T", " ")}</span>
                  </div>
                  <span className={inbound ? "movement-qty movement-qty--in" : "movement-qty movement-qty--out"}>
                    {inbound ? "+" : "−"}{movement.quantity}
                  </span>
                </li>
              );
            })}
          </ul>
          <nav aria-label="Accesos rápidos" className="actions">
            <Link href="/movements">Ver kardex</Link>
            <Link href="/alerts">Ver alertas</Link>
            <Link href="/reports">Ver reportes</Link>
          </nav>
        </>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const { metrics, trend, recentMovements, isError, error } = useDashboardData("demo-org");
  const { isConnected } = useSSE({ 
    channels: ['movements', 'alerts', 'stock'],
    autoConnect: true 
  });

  const [liveMetrics, setLiveMetrics] = useState(metrics.data ?? { totalValue: 0, skuCount: 0, openAlerts: 0, movementsCount: 0 });
  const [liveTrend, setLiveTrend] = useState(trend.data ?? []);
  const [liveMovements, setLiveMovements] = useState(recentMovements.data ?? []);

  useEffect(() => {
    if (metrics.data) setLiveMetrics(metrics.data);
  }, [metrics.data]);

  useEffect(() => {
    if (trend.data) setLiveTrend(trend.data);
  }, [trend.data]);

  useEffect(() => {
    if (recentMovements.data) setLiveMovements(recentMovements.data);
  }, [recentMovements.data]);

  if (isError) {
    return (
      <section className="stack">
        <div className="card" role="alert">
          <p>Error al cargar el dashboard: {error?.message}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="stack">
      <Suspense fallback={<SkeletonMetricCard />}>
        <DashboardHeader 
          locale="es" 
          orgName="Demo" 
          liveIndicator={<LiveIndicator channels={['movements', 'alerts', 'stock']} />}
        />
        <MetricCards currency="EUR" locale="es" metrics={liveMetrics} />
      </Suspense>

      <Suspense fallback={<div style={{ height: "10rem" }}><SkeletonDashboard /></div>}>
        <TrendChartSection trendData={liveTrend} />
      </Suspense>

      <Suspense fallback={<SkeletonDashboard />}>
        <RecentMovements movements={liveMovements} />
      </Suspense>
    </section>
  );
}