'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useUIStore } from '@/lib/stores/ui-store';
import { toast } from '@/lib/stores/toast-store';

export interface SSEEvent<T = unknown> {
  type: string;
  channel: string;
  payload: T;
  timestamp: string;
  orgId: string;
}

export interface UseSSEReturn {
  isConnected: boolean;
  lastEvent: SSEEvent | null;
  reconnectCount: number;
  connect: () => void;
  disconnect: () => void;
}

interface SSEOptions {
  channels?: Array<'movements' | 'alerts' | 'stock' | 'dashboard'>;
  onEvent?: (event: SSEEvent) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
  autoConnect?: boolean;
}

export function useSSE(options: SSEOptions = {}): UseSSEReturn {
  const {
    channels = ['movements', 'alerts', 'stock'],
    onEvent,
    onConnect,
    onDisconnect,
    onError,
    autoConnect = true,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<SSEEvent | null>(null);
  const [reconnectCount, setReconnectCount] = useState(0);

  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 10;
  const baseReconnectDelay = 1000;

  const connect = useCallback(() => {
    if (eventSourceRef.current?.readyState === EventSource.OPEN) return;

    const params = new URLSearchParams();
    params.set('channels', channels.join(','));

    const es = new EventSource(`/api/events?${params.toString()}`);
    eventSourceRef.current = es;

    es.onopen = () => {
      setIsConnected(true);
      reconnectAttempts.current = 0;
      setReconnectCount(0);
      onConnect?.();
    };

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const sseEvent: SSEEvent = {
          type: data.type,
          channel: data.channel,
          payload: data.payload,
          timestamp: data.timestamp,
          orgId: data.orgId,
        };
        setLastEvent(sseEvent);
        onEvent?.(sseEvent);
      } catch (err) {
        console.error('Error parsing SSE event:', err);
      }
    };

    es.addEventListener('movements', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'movement_created' || data.type === 'movement_updated') {
          toast.info('Nuevo movimiento', 'Se ha registrado un movimiento');
        }
      } catch {}
    });

    es.addEventListener('alerts', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'alert_created') {
          toast.warning('Nueva alerta', data.payload?.message || 'Se ha generado una alerta');
        }
      } catch {}
    });

    es.addEventListener('stock', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'stock_updated') {
          toast.info('Stock actualizado', 'El stock ha cambiado');
        }
      } catch {}
    });

    es.addEventListener('heartbeat', () => {});

    es.onerror = (err) => {
      setIsConnected(false);
      onError?.(err);

      if (reconnectAttempts.current < maxReconnectAttempts) {
        const delay = baseReconnectDelay * Math.pow(2, reconnectAttempts.current);
        reconnectTimeoutRef.current = setTimeout(() => {
          reconnectAttempts.current++;
          setReconnectCount(reconnectAttempts.current);
          connect();
        }, delay);
      } else {
        toast.error('Conexión perdida', 'No se pudo reconectar. Recarga la página.');
      }
    };
  }, [channels, onEvent, onConnect, onError]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setIsConnected(false);
    onDisconnect?.();
  }, [onDisconnect]);

  useEffect(() => {
    if (autoConnect) {
      connect();
    }
    return () => disconnect();
  }, [autoConnect, connect, disconnect]);

  return { isConnected, lastEvent, reconnectCount, connect, disconnect };
}

export function useSSEChannel<T = unknown>(
  channel: 'movements' | 'alerts' | 'stock' | 'dashboard',
  onEvent?: (event: SSEEvent<T>) => void
) {
  const { lastEvent } = useSSE({
    channels: [channel],
    onEvent: onEvent as (event: SSEEvent) => void,
  });

  return lastEvent as SSEEvent<T> | null;
}