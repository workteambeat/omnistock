"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "./icon";
import { cn } from "./cn";

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon?: IconName;
  action: () => void;
  keywords?: string[];
}

export function CommandPalette({ items }: { items: CommandItem[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const filteredItems = items.filter((item) => {
    const searchText = `${item.label} ${item.description ?? ""} ${item.keywords?.join(" ") ?? ""}`.toLowerCase();
    return searchText.includes(query.toLowerCase());
  });

  const openPalette = useCallback(() => {
    setOpen(true);
    setQuery("");
    setSelectedIndex(0);
  }, []);

  const closePalette = useCallback(() => {
    setOpen(false);
  }, []);

  const executeItem = useCallback((item: CommandItem) => {
    closePalette();
    item.action();
  }, [closePalette]);

  // Keyboard shortcut (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "k") {
        event.preventDefault();
        openPalette();
      }
      if (event.key === "Escape") {
        closePalette();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [openPalette, closePalette]);

  // Focus input when opened
  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  // Keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, filteredItems.length - 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
        break;
      case "Enter":
        event.preventDefault();
        if (filteredItems[selectedIndex]) {
          executeItem(filteredItems[selectedIndex]);
        }
        break;
    }
  };

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current && filteredItems[selectedIndex]) {
      const item = listRef.current.children[selectedIndex] as HTMLElement;
      item?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [selectedIndex, filteredItems]);

  if (!open) return null;

  return (
    <div className="command-overlay" onClick={closePalette}>
      <div className="command-palette" onClick={(e) => e.stopPropagation()}>
        <div className="command-input-wrapper">
          <Icon name="search" size={20} className="command-search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="command-input"
            placeholder="Buscar acciones..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            aria-label="Buscar acciones"
            autoComplete="off"
          />
          <kbd className="command-kbd">ESC</kbd>
        </div>

        <ul ref={listRef} className="command-list" role="listbox">
          {filteredItems.length === 0 ? (
            <li className="command-empty">No se encontraron acciones</li>
          ) : (
            filteredItems.map((item, index) => (
              <li
                key={item.id}
                role="option"
                aria-selected={index === selectedIndex}
                className={cn("command-item", index === selectedIndex && "selected")}
                onClick={() => executeItem(item)}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                {item.icon && <Icon name={item.icon} size={18} className="command-item-icon" />}
                <div className="command-item-text">
                  <span className="command-item-label">{item.label}</span>
                  {item.description && <span className="command-item-description">{item.description}</span>}
                </div>
                {index === selectedIndex && <kbd className="command-enter">↵</kbd>}
              </li>
            ))
          )}
        </ul>

        <div className="command-footer">
          <span><kbd>↑↓</kbd> Navegar</span>
          <span><kbd>↵</kbd> Seleccionar</span>
          <span><kbd>ESC</kbd> Cerrar</span>
        </div>
      </div>
    </div>
  );
}

// Default commands for OmniStock
export function useDefaultCommands(): CommandItem[] {
  const router = useRouter();

  return [
    {
      id: "nav-dashboard",
      label: "Ir al Dashboard",
      description: "Panel principal con métricas",
      icon: "dashboard",
      action: () => router.push("/dashboard"),
      keywords: ["inicio", "home", "panel"],
    },
    {
      id: "nav-products",
      label: "Ver Productos",
      description: "Catálogo de productos",
      icon: "products",
      action: () => router.push("/products"),
      keywords: ["catalogo", "items", "inventario"],
    },
    {
      id: "nav-movements",
      label: "Registrar Movimiento",
      description: "Entrada, salida o ajuste de stock",
      icon: "movements",
      action: () => router.push("/movements"),
      keywords: ["stock", "entrada", "salida", "kardex"],
    },
    {
      id: "nav-purchases",
      label: "Órdenes de Compra",
      description: "Gestionar compras a proveedores",
      icon: "purchases",
      action: () => router.push("/purchases"),
      keywords: ["compras", "proveedores"],
    },
    {
      id: "nav-sales",
      label: "Órdenes de Venta",
      description: "Gestionar ventas a clientes",
      icon: "sales",
      action: () => router.push("/sales"),
      keywords: ["ventas", "clientes", "pedidos"],
    },
    {
      id: "nav-transfers",
      label: "Transferencias",
      description: "Mover stock entre almacenes",
      icon: "transfers",
      action: () => router.push("/transfers"),
      keywords: ["traslado", "almacen"],
    },
    {
      id: "nav-counts",
      label: "Conteos de Inventario",
      description: "Auditoría y ajustes de stock",
      icon: "counts",
      action: () => router.push("/counts"),
      keywords: ["inventario", "auditoria", "conteo"],
    },
    {
      id: "nav-alerts",
      label: "Alertas",
      description: "Stock bajo, vencimientos",
      icon: "alerts",
      action: () => router.push("/alerts"),
      keywords: ["notificaciones", "stock bajo"],
    },
    {
      id: "nav-reports",
      label: "Reportes",
      description: "Análisis y exportación",
      icon: "reports",
      action: () => router.push("/reports"),
      keywords: ["informes", "analisis", "csv", "excel"],
    },
    {
      id: "nav-settings",
      label: "Configuración",
      description: "Ajustes de la organización",
      icon: "settings",
      action: () => router.push("/settings"),
      keywords: ["ajustes", "preferencias"],
    },
  ];
}