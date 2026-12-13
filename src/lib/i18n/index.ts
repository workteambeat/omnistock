const dictionaries = {
  es: {
    "nav.dashboard": "Panel",
    "nav.products": "Productos",
    "nav.movements": "Movimientos",
    "nav.purchases": "Compras",
    "nav.sales": "Ventas",
    "nav.transfers": "Transferencias",
    "nav.counts": "Conteos",
    "nav.alerts": "Alertas",
    "nav.reports": "Reportes",
    "nav.audit": "Auditoría",
    "nav.settings": "Ajustes",
    "nav.group.operation": "Operación",
    "nav.group.commercial": "Comercial",
    "nav.group.control": "Control",
    "action.save": "Guardar",
    "action.cancel": "Cancelar",
    "action.logout": "Cerrar sesión",
    "theme.system": "Sistema",
    "theme.light": "Claro",
    "theme.dark": "Oscuro",
  },
  en: {
    "nav.dashboard": "Dashboard",
    "nav.products": "Products",
    "nav.movements": "Movements",
    "nav.purchases": "Purchases",
    "nav.sales": "Sales",
    "nav.transfers": "Transfers",
    "nav.counts": "Counts",
    "nav.alerts": "Alerts",
    "nav.reports": "Reports",
    "nav.audit": "Audit",
    "nav.settings": "Settings",
    "nav.group.operation": "Operations",
    "nav.group.commercial": "Commercial",
    "nav.group.control": "Control",
    "action.save": "Save",
    "action.cancel": "Cancel",
    "action.logout": "Sign out",
    "theme.system": "System",
    "theme.light": "Light",
    "theme.dark": "Dark",
  },
} as const;

export type Locale = keyof typeof dictionaries;
export type TranslationKey = keyof (typeof dictionaries)["es"];

export function t(locale: string, key: TranslationKey): string {
  const dict = dictionaries[(locale as Locale) in dictionaries ? (locale as Locale) : "es"];
  return dict[key];
}
