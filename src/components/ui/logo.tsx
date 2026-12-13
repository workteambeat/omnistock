import Link from "next/link";
import { cn } from "./cn";

export function Logo({
  href = "/",
  compact = false,
  className,
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("logo", className)} aria-label="OmniStock, inicio">
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none">
          <path d="M20 3.8 35 12v16L20 36.2 5 28V12L20 3.8Z" stroke="currentColor" strokeWidth="2.2" />
          <path d="m5 12 15 8.5L35 12M20 20.5v15.7" stroke="currentColor" strokeWidth="2.2" />
          <path d="m12.8 7.4 14.4 8.1" stroke="currentColor" strokeWidth="2.2" opacity=".38" />
        </svg>
        <span className="logo-mark-accent" />
      </span>
      {!compact && (
        <span className="logo-wordmark">
          Omni<span>Stock</span>
        </span>
      )}
    </Link>
  );
}
