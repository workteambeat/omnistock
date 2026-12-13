"use client";

import { useOfflineQueue } from "@/hooks/use-offline";
import { Icon } from "./icon";
import { cn } from "./cn";

export function OfflineIndicator() {
  const { isOnline, pendingCount, isSyncing, syncQueue } = useOfflineQueue();

  if (isOnline && pendingCount === 0) return null;

  return (
    <div
      className={cn(
        "fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg border transition-all",
        isOnline
          ? "bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-700"
          : "bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700"
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2">
        <Icon
          name={isOnline ? (isSyncing ? "loader" : "wifi") : "wifiOff"}
          size={16}
          className={cn(isSyncing && "animate-spin")}
        />
        <span className="text-sm font-medium">
          {isOnline
            ? isSyncing
              ? "Sincronizando..."
              : pendingCount === 1
              ? "1 cambio pendiente"
              : `${pendingCount} cambios pendientes`
            : "Sin conexión"}
        </span>
      </div>
      {isOnline && pendingCount > 0 && !isSyncing && (
        <button
          onClick={syncQueue}
          className="ml-2 px-2 py-1 text-xs bg-white/50 hover:bg-white rounded border border-current/20"
          aria-label="Sincronizar ahora"
        >
          Sincronizar ahora
        </button>
      )}
    </div>
  );
}