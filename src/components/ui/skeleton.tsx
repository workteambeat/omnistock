import { cn } from "./cn";

interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
  variant?: "text" | "circular" | "rectangular" | "card";
  width?: string | number;
  height?: string | number;
}

export function Skeleton({
  className,
  style,
  variant = "text",
  width,
  height,
}: SkeletonProps) {
  const baseStyles = {
    background: "linear-gradient(90deg, var(--color-border) 25%, color-mix(in oklab, var(--color-accent) 20%, var(--color-border)) 50%, var(--color-border) 75%)",
    backgroundSize: "200% 100%",
    animation: "shimmer 1.5s infinite",
    borderRadius: variant === "circular" ? "999px" : variant === "text" ? "0.35rem" : "var(--radius-sm)",
  } as React.CSSProperties;

  if (variant === "text") {
    return (
      <div className={cn("skeleton-text", className)} style={{ ...baseStyles, ...style, width, height: height ?? "1rem" }} aria-hidden="true" />
    );
  }

  if (variant === "circular") {
    const size = width ?? height ?? "3rem";
    return (
      <div
        className={cn("skeleton-circular", className)}
        style={{ ...baseStyles, ...style, width: size, height: size, borderRadius: "999px" }}
        aria-hidden="true"
      />
    );
  }

  if (variant === "rectangular") {
    return (
      <div
        className={cn("skeleton-rect", className)}
        style={{ ...baseStyles, ...style, width: width ?? "100%", height: height ?? "1rem" }}
        aria-hidden="true"
      />
    );
  }

  if (variant === "card") {
    return (
      <div className={cn("skeleton-card", className)} style={{ width: width ?? "100%" }} aria-hidden="true">
        <div style={{ ...baseStyles, height: "1.25rem", width: "60%", marginBottom: "0.5rem" }} />
        <div style={{ ...baseStyles, height: "0.875rem", width: "40%", marginBottom: "0.375rem" }} />
        <div style={{ ...baseStyles, height: "0.875rem", width: "80%" }} />
      </div>
    );
  }

  return null;
}

export function SkeletonText({ lines = 3, className, width }: { lines?: number; className?: string; width?: string }) {
  return (
    <div className={cn("skeleton-lines", className)} style={{ width }}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} variant="text" width={i === lines - 1 ? "60%" : "100%"} style={{ marginBottom: lines > 1 ? "0.5rem" : 0 }} />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="table-wrapper" role="table" aria-label="Cargando tabla">
      <table>
        <thead>
          <tr>
            {Array.from({ length: columns }, (_, i) => (
              <th key={i}><Skeleton variant="text" width="80%" /></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row}>
              {Array.from({ length: columns }, (_, col) => (
                <td key={col}><Skeleton variant="text" width="90%" /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonMetricCard() {
  return (
    <div className="metric-card skeleton-card">
      <div className="metric-top">
        <Skeleton variant="text" width="8rem" />
        <Skeleton variant="circular" width="2rem" height="2rem" />
      </div>
      <Skeleton variant="text" width="5rem" style={{ fontSize: "clamp(1.45rem, 2.3vw, 2rem)" }} />
      <Skeleton variant="text" width="10rem" style={{ marginTop: "0.55rem" }} />
    </div>
  );
}

export function SkeletonDashboard() {
  return (
    <section className="stack" aria-busy="true">
      <div className="page-header">
        <div>
          <p className="eyebrow"><Skeleton variant="text" width="8rem" /></p>
          <Skeleton variant="text" width="6rem" style={{ fontSize: "clamp(1.85rem, 2.8vw, 2.65rem)" }} />
          <Skeleton variant="text" width="20rem" style={{ marginTop: "0.55rem", color: "var(--color-muted)" }} />
        </div>
        <div className="page-header-actions">
          <Skeleton variant="rectangular" width="10rem" height="2.75rem" />
          <Skeleton variant="rectangular" width="8rem" height="2.75rem" />
        </div>
      </div>

      <dl className="metric-grid">
        {[1, 2, 3, 4].map((i) => (
          <SkeletonMetricCard key={i} />
        ))}
      </dl>

      <div className="card">
        <div className="card-header">
          <div>
            <p className="eyebrow"><Skeleton variant="text" width="6rem" /></p>
            <Skeleton variant="text" width="8rem" />
          </div>
          <Skeleton variant="rectangular" width="6rem" height="1.65rem" />
        </div>
        <div style={{ height: "10rem" }}>
          <SkeletonTable rows={7} columns={1} />
        </div>
      </div>

      <section className="card" aria-labelledby="recent-movements-title">
        <div className="card-header">
          <div>
            <p className="eyebrow"><Skeleton variant="text" width="6rem" /></p>
            <Skeleton variant="text" width="8rem" />
          </div>
          <Skeleton variant="rectangular" width="6rem" height="1.65rem" />
        </div>
        <SkeletonTable rows={5} columns={3} />
        <nav className="actions">
          <Skeleton variant="rectangular" width="6rem" height="2.75rem" />
          <Skeleton variant="rectangular" width="6rem" height="2.75rem" />
          <Skeleton variant="rectangular" width="6rem" height="2.75rem" />
        </nav>
      </section>
    </section>
  );
}