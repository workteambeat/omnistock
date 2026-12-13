"use client";

import { useEffect, useState, useCallback } from "react";
import { enqueueMutation, getPendingMutations, removeMutation, incrementRetries, getPendingCount, setLastSyncTime } from "@/lib/offline/queue";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "@/lib/stores/toast-store";

export interface OfflineQueueStatus {
  pendingCount: number;
  isSyncing: boolean;
  lastSyncTime: number | null;
}

export function useOfflineQueue() {
  const { session } = useAuth();
  const [status, setStatus] = useState<OfflineQueueStatus>({
    pendingCount: 0,
    isSyncing: false,
    lastSyncTime: null,
  });
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);

  const refreshCount = useCallback(async () => {
    if (!session?.user?.orgId) return;
    const count = await getPendingCount(session.user.orgId);
    setStatus((prev) => ({ ...prev, pendingCount: count }));
  }, [session?.user?.orgId]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (session?.user?.orgId) {
      refreshCount();
      const interval = setInterval(refreshCount, 30000);
      return () => clearInterval(interval);
    }
  }, [session?.user?.orgId, refreshCount]);

  const addToQueue = useCallback(async (
    type: "create" | "update" | "delete",
    entity: string,
    entityId: string,
    payload: unknown
  ) => {
    if (!session?.user?.orgId) throw new Error("No organization");
    
    await enqueueMutation({
      type,
      entity,
      entityId,
      payload,
      orgId: session.user.orgId,
    });
    await refreshCount();
  }, [session?.user?.orgId, refreshCount]);

  const syncQueue = useCallback(async () => {
    if (!session?.user?.orgId || !isOnline || status.isSyncing) return;
    
    setStatus((prev) => ({ ...prev, isSyncing: true }));
    
    try {
      const mutations = await getPendingMutations(session.user.orgId);
      let successCount = 0;
      let failCount = 0;

      for (const mutation of mutations) {
        try {
          const url = `/api/${mutation.entity}${mutation.entityId ? `/${mutation.entityId}` : ""}`;
          const method = mutation.type === "delete" ? "DELETE" : mutation.type === "create" ? "POST" : "PATCH";
          
          const response = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: mutation.type !== "delete" ? JSON.stringify(mutation.payload) : undefined,
          });

          if (response.ok) {
            await removeMutation(mutation.id);
            successCount++;
          } else if (response.status >= 500) {
            await incrementRetries(mutation.id);
            failCount++;
          } else {
            await removeMutation(mutation.id);
            failCount++;
          }
        } catch {
          await incrementRetries(mutation.id);
          failCount++;
        }
      }

      if (successCount > 0) {
        await setLastSyncTime(session.user.orgId!, Date.now());
      }

      await refreshCount();
      
      if (successCount > 0) {
        toast.success("Sincronización completada", `${successCount} cambios enviados`);
      }
      if (failCount > 0) {
        toast.warning("Algunos cambios fallaron", `${failCount} pendientes de reintentar`);
      }
    } catch {
      toast.error("Error de sincronización", "No se pudo procesar la cola");
    } finally {
      setStatus((prev) => ({ ...prev, isSyncing: false }));
    }
  }, [session?.user?.orgId, isOnline, status.isSyncing, refreshCount]);

  useEffect(() => {
    if (isOnline && status.pendingCount > 0 && !status.isSyncing) {
      const timer = setTimeout(() => syncQueue(), 5000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, status.pendingCount, status.isSyncing, syncQueue]);

  return {
    ...status,
    isOnline,
    addToQueue,
    syncQueue,
  };
}