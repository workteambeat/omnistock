"use client";

import { useEffect, useCallback } from "react";

interface Shortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
  action: () => void;
  description?: string;
  preventDefault?: boolean;
}

export function useKeyboardShortcuts(shortcuts: Shortcut[], enabled = true) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      // Don't trigger shortcuts when typing in inputs
      const target = event.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      ) {
        return;
      }

      for (const shortcut of shortcuts) {
        const keyMatches = event.key.toLowerCase() === shortcut.key.toLowerCase();
        const ctrlMatches = !!shortcut.ctrl === (event.ctrlKey || event.metaKey);
        const shiftMatches = !!shortcut.shift === event.shiftKey;
        const altMatches = !!shortcut.alt === event.altKey;

        if (keyMatches && ctrlMatches && shiftMatches && altMatches) {
          if (shortcut.preventDefault !== false) {
            event.preventDefault();
          }
          shortcut.action();
          break;
        }
      }
    },
    [shortcuts, enabled]
  );

  useEffect(() => {
    if (!enabled) return;
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown, enabled]);
}

// Common shortcuts
export function createNavigationShortcuts(
  navigate: (href: string) => void,
): Shortcut[] {
  return [
    { key: "d", ctrl: true, action: () => navigate("/dashboard"), description: "Ir al dashboard" },
    { key: "p", ctrl: true, action: () => navigate("/products"), description: "Ir a productos" },
    { key: "m", ctrl: true, action: () => navigate("/movements"), description: "Ir a movimientos" },
    { key: "c", ctrl: true, action: () => navigate("/purchases"), description: "Ir a compras" },
    { key: "v", ctrl: true, action: () => navigate("/sales"), description: "Ir a ventas" },
    { key: "t", ctrl: true, action: () => navigate("/transfers"), description: "Ir a transferencias" },
    { key: "a", ctrl: true, action: () => navigate("/alerts"), description: "Ir a alertas" },
    { key: "r", ctrl: true, action: () => navigate("/reports"), description: "Ir a reportes" },
    { key: "s", ctrl: true, action: () => navigate("/settings"), description: "Ir a configuración" },
  ];
}

export function createActionShortcuts(actions: Record<string, () => void>): Shortcut[] {
  return [
    { key: "n", ctrl: true, action: actions.new, description: "Nuevo" },
    { key: "f", ctrl: true, action: actions.search, description: "Buscar" },
    { key: "e", ctrl: true, action: actions.edit, description: "Editar" },
    { key: "s", ctrl: true, shift: true, action: actions.save, description: "Guardar" },
    { key: "z", ctrl: true, action: actions.undo, description: "Deshacer" },
    { key: "y", ctrl: true, action: actions.redo, description: "Rehacer" },
    { key: "Escape", action: actions.cancel, description: "Cancelar/Cerrar" },
  ];
}