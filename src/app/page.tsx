import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const features: { icon: IconName; title: string; description: string }[] = [
  {
    icon: "products",
    title: "Catálogo vivo",
    description: "SKUs, variantes, kits y códigos de barras en una estructura pensada para crecer.",
  },
  {
    icon: "movements",
    title: "Kardex inmutable",
    description: "Cada entrada y salida queda registrada. El stock se calcula desde los movimientos.",
  },
  {
    icon: "purchases",
    title: "Compras y ventas",
    description: "Órdenes, reservas y despachos conectados con el inventario real de cada almacén.",
  },
  {
    icon: "transfers",
    title: "Transferencias",
    description: "Mueve stock entre almacenes con tránsito visible y recepciones parciales.",
  },
  {
    icon: "counts",
    title: "Conteos y FEFO",
    description: "Ajustes auditados, lotes, series y vencimientos para una operación sin sorpresas.",
  },
  {
    icon: "alerts",
    title: "Alertas proactivas",
    description: "Reposición sugerida antes de que un producto clave se quede sin existencias.",
  },
];

const bars = [42, 58, 46, 78, 62, 88, 72];

const previewRows = [
  { sku: "OMN-1042", name: "Camiseta orgánica", qty: "128", status: "Estable", tone: "success" as const },
  { sku: "OMN-2210", name: "Pack de café", qty: "24", status: "Bajo stock", tone: "warning" as const },
  { sku: "OMN-3381", name: "Lámpara norte", qty: "9", status: "Crítico", tone: "danger" as const },
];

export default function Home() {
  return (
    <div className="landing">
      <header className="site-header">
        <div className="site-container site-header-inner">
          <Logo />
          <nav className="site-nav" aria-label="Principal">
            <a href="#producto">Producto</a>
            <a href="#operaciones">Operaciones</a>
            <a href="#seguridad">Seguridad</a>
          </nav>
          <div className="site-actions">
            <ThemeToggle />
            <ButtonLink href="/login" variant="ghost" size="sm">Entrar</ButtonLink>
            <ButtonLink href="/register" size="sm">Crear cuenta</ButtonLink>
          </div>
        </div>
      </header>

      <main id="contenido" tabIndex={-1}>
        <section className="site-container hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">Sistema operativo de inventario</p>
            <h1 id="hero-title">
              Tu inventario, <span className="hero-highlight">bajo control.</span>
            </h1>
            <p>
              OmniStock conecta catálogo, almacenes, compras y ventas en una sola operación.
              Menos hojas de cálculo, más decisiones con datos.
            </p>
            <div className="hero-actions">
              <ButtonLink href="/register" size="lg">
                Empezar gratis
                <Icon name="arrowRight" />
              </ButtonLink>
              <ButtonLink href="/login" variant="secondary" size="lg">
                Ver el panel
              </ButtonLink>
            </div>
            <ul className="hero-proof" aria-label="Características destacadas">
              <li><Icon name="check" size={14} /> Sin tarjeta</li>
              <li><Icon name="check" size={14} /> Multiempresa</li>
              <li><Icon name="check" size={14} /> Datos aislados</li>
            </ul>
          </div>

          <div className="hero-visual" role="img" aria-label="Vista previa del panel de OmniStock">
            <div className="floating-note floating-note--top">
              <span className="live-dot" aria-hidden="true" />
              Stock sincronizado
            </div>
            <div className="dashboard-preview">
              <div className="preview-topbar">
                <div className="preview-dots" aria-hidden="true"><span /><span /><span /></div>
                <span className="preview-title">Panel de operaciones</span>
                <Badge tone="accent">En vivo</Badge>
              </div>
              <div className="preview-body">
                <div className="preview-metrics">
                  <div className="preview-metric"><span>Inventario</span><strong>248.920 €</strong></div>
                  <div className="preview-metric"><span>SKUs</span><strong>1.284</strong></div>
                  <div className="preview-metric"><span>Alertas</span><strong>7</strong></div>
                </div>
                <div className="preview-chart">
                  <div className="preview-chart-head">
                    <span>Movimientos · 7 días</span>
                    <span>+18,4%</span>
                  </div>
                  <div className="preview-bars" aria-hidden="true">
                    {bars.map((height, index) => (
                      <span key={index} style={{ height: `${height}%` }} />
                    ))}
                  </div>
                </div>
                <div className="preview-table">
                  {previewRows.map((row) => (
                    <div className="preview-row" key={row.sku}>
                      <strong>{row.name}</strong>
                      <span>{row.qty}</span>
                      <Badge tone={row.tone}>{row.status}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="floating-note floating-note--bottom">
              <Icon name="scan" size={15} />
              Último movimiento · hace 2 min
            </div>
          </div>
        </section>

        <section className="site-container section" id="producto" aria-labelledby="features-title">
          <div className="section-head">
            <p className="eyebrow">Todo el ciclo</p>
            <h2 id="features-title">De la recepción al último escaneo.</h2>
            <p>
              Una base operativa común para cada movimiento, cada persona y cada empresa.
              Sin reconciliaciones manuales ni versiones distintas de la verdad.
            </p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <span className="feature-icon" aria-hidden="true">
                  <Icon name={feature.icon} size={20} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="site-container" id="operaciones" aria-labelledby="workflow-title">
          <div className="workflow-panel">
            <div>
              <p className="eyebrow">Una fuente de verdad</p>
              <h2 id="workflow-title">La operación se ve. Y se puede explicar.</h2>
              <p>
                OmniStock no solo suma cantidades: deja una historia clara de por qué el stock está donde está.
              </p>
              <ol className="workflow-steps">
                <li className="workflow-step">
                  <span className="workflow-step-num">01</span>
                  <div><strong>Configura</strong><span>Empresa, almacenes, moneda y reglas de stock.</span></div>
                </li>
                <li className="workflow-step">
                  <span className="workflow-step-num">02</span>
                  <div><strong>Opera</strong><span>Compras, ventas, transferencias y conteos desde un mismo flujo.</span></div>
                </li>
                <li className="workflow-step">
                  <span className="workflow-step-num">03</span>
                  <div><strong>Decide</strong><span>Alertas, reportes y valoración listos para actuar.</span></div>
                </li>
              </ol>
            </div>
            <div className="workflow-kardex" role="img" aria-label="Ejemplo de kardex con entradas, transferencias y ajustes">
              <div className="workflow-kardex-head">
                <span>Kardex · Almacén central</span>
                <span className="live-dot" aria-hidden="true" />
              </div>
              <div className="workflow-kardex-row">
                <strong>Entrada · Compra</strong><span>+24</span><Badge tone="success">Aplicado</Badge>
              </div>
              <div className="workflow-kardex-row">
                <strong>Transferencia · Norte</strong><span>−8</span><Badge tone="success">Recibido</Badge>
              </div>
              <div className="workflow-kardex-row">
                <strong>Salida · Venta</strong><span>−3</span><Badge tone="success">Aplicado</Badge>
              </div>
              <div className="workflow-kardex-row">
                <strong>Ajuste · Conteo</strong><span>+1</span><Badge tone="warning">Auditado</Badge>
              </div>
            </div>
          </div>
        </section>

        <section className="site-container section" id="seguridad" aria-labelledby="security-title">
          <div className="section-head">
            <p className="eyebrow">Diseñado para operar</p>
            <h2 id="security-title">Tranquilidad en cada capa.</h2>
            <p>
              Aislamiento por organización, contraseñas con hash fuerte, sesiones seguras y un historial
              de auditoría que puedes consultar cuando lo necesites.
            </p>
          </div>
          <div className="feature-grid">
            <article className="feature-card">
              <span className="feature-icon" aria-hidden="true"><Icon name="audit" size={20} /></span>
              <h3>Datos aislados por empresa</h3>
              <p>Cada consulta trabaja dentro de su organización. Sin fugas entre cuentas.</p>
            </article>
            <article className="feature-card">
              <span className="feature-icon" aria-hidden="true"><Icon name="clock" size={20} /></span>
              <h3>Trazabilidad completa</h3>
              <p>Auditoría de acciones y un kardex que no se reescribe.</p>
            </article>
            <article className="feature-card">
              <span className="feature-icon" aria-hidden="true"><Icon name="warehouse" size={20} /></span>
              <h3>Listo para tu operación</h3>
              <p>Modo claro, oscuro, responsive y accesible desde el primer día.</p>
            </article>
          </div>
        </section>

        <section className="site-container" aria-labelledby="cta-title">
          <div className="cta-panel">
            <div>
              <h2 id="cta-title">Tu próxima operación empieza ordenada.</h2>
              <p>Crea tu empresa, carga tu catálogo y registra el primer movimiento en minutos.</p>
            </div>
            <div className="hero-actions">
              <ButtonLink href="/register" variant="accent" size="lg">
                Crear mi cuenta
                <Icon name="arrowUpRight" />
              </ButtonLink>
              <ButtonLink href="/login" variant="secondary" size="lg">Ya tengo cuenta</ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-container site-footer-inner">
          <Logo />
          <p>Inventario multiempresa para equipos que necesitan claridad.</p>
          <nav aria-label="Secundaria">
            <a href="#producto">Producto</a>
            <a href="/login">Entrar</a>
            <a href="/register">Crear cuenta</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
