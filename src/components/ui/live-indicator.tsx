"use client";

import { useSSE } from "@/hooks/use-sse";
import { Icon } from "./icon";
import { cn } from "./cn";

interface LiveIndicatorProps {
  channels?: Array<'movements' | 'alerts' | 'stock' | 'dashboard'>;
  className?: string;
}

export function LiveIndicator({ channels = ['movements', 'alerts', 'stock'], className }: LiveIndicatorProps) {
  const { isConnected, reconnectCount } = useSSE({ channels, autoConnect: true });

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium",
        isConnected
          ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
          : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
        className
      )}
      aria-live="polite"
      aria-atomic="true"
    >
      <span
        className={cn(
          "w-2 h-2 rounded-full",
          isConnected ? "bg-green-500 animate-pulse" : "bg-yellow-500"
        )}
        aria-hidden="true"
      />
      <span>{isConnected ? "En vivo" : reconnectCount > 0 ? `Reconectando (${reconnectCount})` : "Desconectado"}</span>
      <Icon name={isConnected ? "wifi" : "wifiOff"} size={12} />
    </div>
  );
}

export function LiveStatusDot({ connected = true, className }: { connected?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "w-2.5 h-2.5 rounded-full",
        connected ? "bg-green-500" : "bg-red-500",
        className
      )}
      aria-label={connected ? "Conectado" : "Desconectado"}
    />
  );
}