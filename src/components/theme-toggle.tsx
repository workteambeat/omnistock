"use client";

import { useEffect, useState } from "react";
import { Icon } from "./ui/icon";
import { useUIStore } from "@/lib/stores/ui-store";

export function ThemeToggle() {
  const { theme, setTheme } = useUIStore();
  const [systemDark, setSystemDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const media = matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(media.matches);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const renderedDark = theme === "dark" || (theme === "system" && systemDark);

  function cycleTheme() {
    const current = theme;
    let next: "light" | "dark" | "system";

    if (current === "system") {
      next = renderedDark ? "light" : "dark";
    } else if (current === "dark") {
      next = "system";
    } else {
      next = "dark";
    }

    setTheme(next);
  }

  function getAriaLabel(): string {
    if (theme === "system") {
      return renderedDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
    }
    return theme === "dark" ? "Cambiar a tema sistema" : "Cambiar a tema sistema";
  }

  function getTooltip(): string {
    if (theme === "system") {
      return renderedDark ? "Tema: Sistema (Oscuro) → Click para Claro" : "Tema: Sistema (Claro) → Click para Oscuro";
    }
    return theme === "dark" ? "Tema: Oscuro → Click para Sistema" : "Tema: Claro → Click para Sistema";
  }

  if (!mounted) {
    return <button type="button" className="icon-btn" aria-hidden="true"><Icon name="moon" size={18} /></button>;
  }

  return (
    <button
      type="button"
      className="icon-btn"
      onClick={cycleTheme}
      aria-label={getAriaLabel()}
      title={getTooltip()}
    >
      <Icon name={renderedDark ? "sun" : "moon"} size={18} />
    </button>
  );
}