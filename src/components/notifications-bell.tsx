"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Icon } from "./ui/icon";

interface Notification {
  id: string;
  type: "alert" | "info" | "warning" | "success";
  title: string;
  message: string;
  href?: string;
  read: boolean;
  createdAt: string;
}

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      // TODO: Replace with real API call
      const mockNotifications: Notification[] = [
        {
          id: "1",
          type: "warning",
          title: "Stock bajo",
          message: "El producto 'Laptop HP' está por debajo del mínimo",
          href: "/alerts",
          read: false,
          createdAt: new Date().toISOString(),
        },
        {
          id: "2",
          type: "info",
          title: "Nueva orden",
          message: "Se ha creado una nueva orden de compra #PO-2024-001",
          href: "/purchases",
          read: false,
          createdAt: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          id: "3",
          type: "success",
          title: "Transferencia completada",
          message: "La transferencia #TR-2024-015 ha sido recibida",
          href: "/transfers",
          read: true,
          createdAt: new Date(Date.now() - 86400000).toISOString(),
        },
      ];
      setNotifications(mockNotifications);
    } catch (error) {
      console.error("Error loading notifications:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && notifications.length === 0) {
      loadNotifications();
    }
  }, [open, notifications.length, loadNotifications]);

  async function markAsRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }

  async function markAllAsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  return (
    <div className="notifications-wrapper">
      <button
        type="button"
        className="notifications-bell"
        onClick={() => setOpen(!open)}
        aria-label={`Notificaciones${unreadCount > 0 ? ` (${unreadCount} sin leer)` : ""}`}
        aria-expanded={open}
      >
        <Icon name="alerts" size={20} />
        {unreadCount > 0 && (
          <span className="notifications-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notifications-panel">
          <div className="notifications-header">
            <h3>Notificaciones</h3>
            {unreadCount > 0 && (
              <button type="button" onClick={markAllAsRead} className="notifications-mark-all">
                Marcar todas como leídas
              </button>
            )}
          </div>

          <div className="notifications-list">
            {loading ? (
              <div className="notifications-loading">Cargando...</div>
            ) : notifications.length === 0 ? (
              <div className="notifications-empty">No hay notificaciones</div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${notification.read ? "read" : "unread"} ${notification.type}`}
                  onClick={() => markAsRead(notification.id)}
                >
                  <div className="notification-icon">
                    <Icon
                      name={
                        notification.type === "warning" ? "alerts" :
                        notification.type === "success" ? "check" :
                        notification.type === "info" ? "sparkles" : "alerts"
                      }
                      size={16}
                    />
                  </div>
                  <div className="notification-content">
                    <strong className="notification-title">{notification.title}</strong>
                    <p className="notification-message">{notification.message}</p>
                    <span className="notification-time">
                      {new Date(notification.createdAt).toLocaleString("es-ES", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  {!notification.read && <span className="notification-dot" aria-label="No leída" />}
                  {notification.href && (
                    <Link href={notification.href} className="notification-link" aria-label="Ver detalle">
                      →
                    </Link>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="notifications-footer">
            <Link href="/alerts" onClick={() => setOpen(false)}>
              Ver todas las alertas →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}