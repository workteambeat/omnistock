import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";
import { Icon } from "./ui/icon";
import { Logo } from "./ui/logo";

export function AuthShell({
  eyebrow = "Acceso seguro",
  title,
  description,
  children,
  footer,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Logo />
        <div className="auth-aside-copy">
          <p className="eyebrow">Sistema operativo de inventario</p>
          <h2>Cada unidad,<br />en su sitio.</h2>
          <p>
            Una sola operación para catálogo, almacenes, compras, ventas y todo lo que ocurre entre medias.
          </p>
          <ul className="auth-benefits">
            <li><span className="auth-benefit-icon"><Icon name="check" size={12} /></span>Stock derivado de movimientos reales</li>
            <li><span className="auth-benefit-icon"><Icon name="check" size={12} /></span>Alertas antes de quedarte sin stock</li>
            <li><span className="auth-benefit-icon"><Icon name="check" size={12} /></span>Datos aislados por empresa</li>
          </ul>
        </div>
        <div className="auth-aside-card" role="img" aria-label="Ejemplo de kardex en vivo">
          <div className="auth-aside-card-head">
            <span>Kardex en vivo</span>
            <span className="live-dot" aria-hidden="true" />
          </div>
          <div className="auth-aside-card-row"><span>Entrada · Almacén central</span><strong>+24</strong></div>
          <div className="auth-aside-card-row"><span>Salida · Venta</span><strong>−3</strong></div>
          <div className="auth-aside-card-row"><span>Transferencia · Norte</span><strong>−8</strong></div>
        </div>
      </aside>

      <main id="contenido" tabIndex={-1} className="auth-main">
        <div className="auth-main-top">
          <Link href="/" className="auth-back">
            <Icon name="arrowRight" size={14} className="rotate-180" />
            Volver al inicio
          </Link>
          <ThemeToggle />
        </div>
        <section className="auth-card" aria-labelledby="auth-title">
          <header className="auth-card-head">
            <p className="eyebrow">{eyebrow}</p>
            <h1 id="auth-title" tabIndex={-1}>{title}</h1>
            <p>{description}</p>
          </header>
          {children}
          {footer && <footer className="auth-switch">{footer}</footer>}
        </section>
        <p className="auth-footnote">OmniStock · Inventario multiempresa con trazabilidad de extremo a extremo.</p>
      </main>
    </div>
  );
}
