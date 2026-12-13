"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { t, type TranslationKey } from "@/lib/i18n";
import { Icon, type IconName } from "./ui/icon";
import { Logo } from "./ui/logo";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "./ui/cn";
import { CommandPalette, useDefaultCommands } from "./ui/command-palette";
import { NotificationsBell } from "./notifications-bell";

type NavLink = { href: string; key: TranslationKey; icon: IconName };

const navGroups: { label: TranslationKey; links: NavLink[] }[] = [
  {
    label: "nav.group.operation",
    links: [
      { href: "/dashboard", key: "nav.dashboard", icon: "dashboard" },
      { href: "/products", key: "nav.products", icon: "products" },
      { href: "/movements", key: "nav.movements", icon: "movements" },
    ],
  },
  {
    label: "nav.group.commercial",
    links: [
      { href: "/purchases", key: "nav.purchases", icon: "purchases" },
      { href: "/sales", key: "nav.sales", icon: "sales" },
      { href: "/transfers", key: "nav.transfers", icon: "transfers" },
    ],
  },
  {
    label: "nav.group.control",
    links: [
      { href: "/counts", key: "nav.counts", icon: "counts" },
      { href: "/alerts", key: "nav.alerts", icon: "alerts" },
      { href: "/reports", key: "nav.reports", icon: "reports" },
      { href: "/audit", key: "nav.audit", icon: "audit" },
      { href: "/settings", key: "nav.settings", icon: "settings" },
    ],
  },
];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OS";
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

export function AppShell({ children, locale, userName }: { children: React.ReactNode; locale: string; userName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  function isActive(href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderLinks(onNavigate?: () => void) {
    return navGroups.map((group) => (
      <div key={group.label}>
        <p className="nav-group-label">{t(locale, group.label)}</p>
        <ul className="nav-list">
          {group.links.map(({ href, key, icon }) => (
            <li key={href}>
              <Link
                href={href}
                className={cn("nav-link", isActive(href) && "nav-link--active")}
                aria-current={isActive(href) ? "page" : undefined}
                onClick={onNavigate}
              >
                <span className="nav-link-icon" aria-hidden="true">
                  <Icon name={icon} size={16} />
                </span>
                {t(locale, key)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ));
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar" aria-label="Barra lateral">
        <div className="sidebar-brand">
          <Logo href="/dashboard" />
          <span className="badge badge-accent">MVP</span>
        </div>
        <nav aria-label="Principal" className="sidebar-nav">
          {renderLinks()}
        </nav>
        <div className="sidebar-foot">
          <div className="user-chip">
            <span className="user-avatar" aria-hidden="true">{initials(userName)}</span>
            <div style={{ minWidth: 0 }}>
              <div className="user-name" title={userName}>{userName}</div>
              <div className="user-role">Sesión activa</div>
            </div>
          </div>
          <div className="sidebar-actions">
            <ThemeToggle />
            <form action="/api/auth/logout" method="post" style={{ flex: 1 }}>
              <button type="submit" className="nav-logout" style={{ width: "100%" }}>
                <Icon name="logout" size={15} />
                {t(locale, "action.logout")}
              </button>
            </form>
          </div>
        </div>
      </aside>

      <header className="mobile-header">
        <Logo href="/dashboard" />
        <div className="site-actions">
          <NotificationsBell />
          <ThemeToggle />
          <button
            type="button"
            className="icon-btn"
            aria-label="Abrir menú de navegación"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen(true)}
          >
            <Icon name="menu" size={19} />
          </button>
        </div>
      </header>

      <CommandPalette items={useDefaultCommands()} />

      <dialog
        id="mobile-nav"
        ref={dialogRef}
        className="mobile-drawer"
        aria-label="Menú de navegación"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <div className="mobile-drawer-inner">
          <div className="mobile-drawer-head">
            <Logo href="/dashboard" />
            <button type="button" className="icon-btn" aria-label="Cerrar menú" onClick={() => setOpen(false)}>
              <Icon name="close" size={18} />
            </button>
          </div>
          <nav aria-label="Principal" className="sidebar-nav">
            {renderLinks(() => setOpen(false))}
          </nav>
          <div className="mobile-drawer-foot">
            <div className="user-chip">
              <span className="user-avatar" aria-hidden="true">{initials(userName)}</span>
              <div style={{ minWidth: 0 }}>
                <div className="user-name" title={userName}>{userName}</div>
                <div className="user-role">Sesión activa</div>
              </div>
            </div>
            <form action="/api/auth/logout" method="post">
              <button type="submit" className="nav-logout" style={{ width: "100%" }}>
                <Icon name="logout" size={15} />
                {t(locale, "action.logout")}
              </button>
            </form>
          </div>
        </div>
      </dialog>

      <main id="contenido" tabIndex={-1} className="app-main">
        <div className="app-main-inner">{children}</div>
      </main>
    </div>
  );
}
