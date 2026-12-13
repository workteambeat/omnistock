import { Badge } from "./ui/badge";
import { Icon } from "./ui/icon";

export function TrendChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <section className="card" aria-labelledby="trend-title">
      <div className="card-header">
        <div>
          <p className="eyebrow">Actividad</p>
          <h2 id="trend-title">Movimientos de los últimos 7 días</h2>
        </div>
        <Badge tone="accent"><Icon name="reports" size={11} /> {total} u.</Badge>
      </div>
      <div role="img" aria-label={`Total de unidades movidas: ${total}`} className="trend-bars">
        {data.map((item) => (
          <div key={item.label} className="trend-bar">
            <div style={{ blockSize: `${Math.max(4, (item.value / max) * 100)}%` }} aria-hidden="true" />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
      <div className="table-wrapper">
        <table>
          <caption>Unidades movidas por día</caption>
          <thead><tr><th scope="col">Día</th><th scope="col">Unidades</th></tr></thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.label}><th scope="row">{item.label}</th><td>{item.value}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
