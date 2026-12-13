import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { abcAnalysis, coverageReport } from "@/modules/reports/abc-analysis";
import { SkeletonTable } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

async function AdvancedReportsHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Análisis Avanzado</p>
        <h1>Reportes Avanzados</h1>
      </div>
    </header>
  );
}

async function ABCAnalysisSection({ orgId }: { orgId: string }) {
  const result = await abcAnalysis(orgId, { limit: 50 });

  return (
    <section className="card" aria-labelledby="abc-analysis-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Análisis ABC</p>
          <h2 id="abc-analysis-title">Clasificación de Productos</h2>
        </div>
      </div>

      <div className="abc-summary">
        <div className="abc-category">
          <Badge tone="success">A</Badge>
          <span>{result.summary.categoryA.count} productos ({result.summary.categoryA.percentage.toFixed(1)}%)</span>
          <span className="text-muted">{result.summary.categoryA.valuePercentage.toFixed(1)}% del valor</span>
        </div>
        <div className="abc-category">
          <Badge tone="warning">B</Badge>
          <span>{result.summary.categoryB.count} productos ({result.summary.categoryB.percentage.toFixed(1)}%)</span>
          <span className="text-muted">{result.summary.categoryB.valuePercentage.toFixed(1)}% del valor</span>
        </div>
        <div className="abc-category">
          <Badge tone="danger">C</Badge>
          <span>{result.summary.categoryC.count} productos ({result.summary.categoryC.percentage.toFixed(1)}%)</span>
          <span className="text-muted">{result.summary.categoryC.valuePercentage.toFixed(1)}% del valor</span>
        </div>
      </div>

      <div className="table-wrapper" role="region" aria-labelledby="abc-analysis-title" tabIndex={0}>
        <table>
          <caption>Top 50 productos por valor de movimiento</caption>
          <thead>
            <tr>
              <th scope="col">SKU</th>
              <th scope="col">Producto</th>
              <th scope="col">Categoría</th>
              <th scope="col">Valor Total</th>
              <th scope="col">Cantidad</th>
              <th scope="col">Movimientos</th>
              <th scope="col">% Acumulado</th>
            </tr>
          </thead>
          <tbody>
            {result.items.length === 0 ? (
              <tr><td colSpan={7} className="empty-cell">No hay datos para mostrar.</td></tr>
            ) : result.items.map((item) => (
              <tr key={item.productId}>
                <th scope="row" data-label="SKU">{item.sku}</th>
                <td data-label="Producto">{item.name}</td>
                <td data-label="Categoría">
                  <Badge tone={item.category === "A" ? "success" : item.category === "B" ? "warning" : "danger"}>
                    {item.category}
                  </Badge>
                </td>
                <td data-label="Valor Total">{item.totalValue.toFixed(2)}</td>
                <td data-label="Cantidad">{item.totalQuantity.toFixed(0)}</td>
                <td data-label="Movimientos">{item.movementCount}</td>
                <td data-label="% Acumulado">{item.cumulativePercentage.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

async function CoverageReportSection({ orgId }: { orgId: string }) {
  const items = await coverageReport(orgId, { days: 30 });
  const needsReorder = items.filter((i) => i.needsReorder);

  return (
    <section className="card" aria-labelledby="coverage-report-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Cobertura de Stock</p>
          <h2 id="coverage-report-title">Días de Cobertura</h2>
        </div>
        <Badge tone="warning">{needsReorder.length} productos necesitan reorden</Badge>
      </div>

      <div className="table-wrapper" role="region" aria-labelledby="coverage-report-title" tabIndex={0}>
        <table>
          <caption>Días de cobertura por producto (basado en consumo promedio de 30 días)</caption>
          <thead>
            <tr>
              <th scope="col">SKU</th>
              <th scope="col">Producto</th>
              <th scope="col">Stock Actual</th>
              <th scope="col">Consumo Diario</th>
              <th scope="col">Días Cobertura</th>
              <th scope="col">Punto Reorden</th>
              <th scope="col">Sugerido</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={7} className="empty-cell">No hay datos para mostrar.</td></tr>
            ) : items.slice(0, 20).map((item) => (
              <tr key={item.productId} className={item.needsReorder ? "warning-row" : ""}>
                <th scope="row" data-label="SKU">{item.sku}</th>
                <td data-label="Producto">{item.name}</td>
                <td data-label="Stock Actual">{item.currentStock.toFixed(0)}</td>
                <td data-label="Consumo Diario">{item.avgDailyConsumption.toFixed(2)}</td>
                <td data-label="Días Cobertura">
                  <Badge tone={item.daysOfCoverage < 7 ? "danger" : item.daysOfCoverage < 14 ? "warning" : "success"}>
                    {item.daysOfCoverage === 999 ? "∞" : item.daysOfCoverage.toFixed(1)}
                  </Badge>
                </td>
                <td data-label="Punto Reorden">{item.reorderPoint.toFixed(0)}</td>
                <td data-label="Sugerido">{item.suggestedOrderQuantity > 0 ? item.suggestedOrderQuantity : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function AdvancedReportsPage() {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  return (
    <section className="stack">
      <AdvancedReportsHeader />

      <Suspense fallback={<SkeletonTable rows={5} columns={7} />}>
        <ABCAnalysisSection orgId={orgId} />
      </Suspense>

      <Suspense fallback={<SkeletonTable rows={5} columns={7} />}>
        <CoverageReportSection orgId={orgId} />
      </Suspense>
    </section>
  );
}