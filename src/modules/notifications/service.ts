export interface Notification {
  id: string;
  orgId: string;
  userId?: string;
  type: "alert" | "info" | "warning" | "success";
  title: string;
  message: string;
  href?: string;
  read: boolean;
  createdAt: Date;
}

export interface CreateNotificationInput {
  orgId: string;
  userId?: string;
  type: "alert" | "info" | "warning" | "success";
  title: string;
  message: string;
  href?: string;
}

export async function createNotification(input: CreateNotificationInput): Promise<Notification> {
  const notification: Notification = {
    id: crypto.randomUUID(),
    orgId: input.orgId,
    userId: input.userId,
    type: input.type,
    title: input.title,
    message: input.message,
    href: input.href,
    read: false,
    createdAt: new Date(),
  };

  // In production, insert into database
  // For now, we'll use a simple in-memory store
  await storeNotification(notification);

  return notification;
}

// Simple in-memory store (replace with database in production)
const notificationsStore = new Map<string, Notification[]>();

async function storeNotification(notification: Notification) {
  const key = `${notification.orgId}:${notification.userId ?? "all"}`;
  const existing = notificationsStore.get(key) ?? [];
  existing.unshift(notification);
  // Keep only last 100 notifications per org/user
  if (existing.length > 100) {
    existing.pop();
  }
  notificationsStore.set(key, existing);
}

export async function listNotifications(orgId: string, userId?: string): Promise<Notification[]> {
  const key = `${orgId}:${userId ?? "all"}`;
  return notificationsStore.get(key) ?? [];
}

export async function markAsRead(orgId: string, notificationId: string, userId?: string): Promise<void> {
  const key = `${orgId}:${userId ?? "all"}`;
  const notifications = notificationsStore.get(key) ?? [];
  const notification = notifications.find((n) => n.id === notificationId);
  if (notification) {
    notification.read = true;
  }
}

export async function markAllAsRead(orgId: string, userId?: string): Promise<void> {
  const key = `${orgId}:${userId ?? "all"}`;
  const notifications = notificationsStore.get(key) ?? [];
  notifications.forEach((n) => (n.read = true));
}

export async function getUnreadCount(orgId: string, userId?: string): Promise<number> {
  const notifications = await listNotifications(orgId, userId);
  return notifications.filter((n) => !n.read).length;
}

// Helper to create common notification types
export async function notifyStockLow(orgId: string, productName: string, currentStock: number, minStock: number) {
  return createNotification({
    orgId,
    type: "warning",
    title: "Stock bajo",
    message: `${productName}: ${currentStock} unidades (mínimo: ${minStock})`,
    href: "/alerts",
  });
}

export async function notifyStockOut(orgId: string, productName: string) {
  return createNotification({
    orgId,
    type: "alert",
    title: "Sin stock",
    message: `${productName} se ha agotado`,
    href: "/alerts",
  });
}

export async function notifyOrderCreated(orgId: string, orderNumber: string, type: "purchase" | "sale") {
  return createNotification({
    orgId,
    type: "info",
    title: type === "purchase" ? "Nueva orden de compra" : "Nueva orden de venta",
    message: `Orden ${orderNumber} creada`,
    href: type === "purchase" ? "/purchases" : "/sales",
  });
}

export async function notifyTransferCompleted(orgId: string, transferNumber: string) {
  return createNotification({
    orgId,
    type: "success",
    title: "Transferencia completada",
    message: `Transferencia ${transferNumber} recibida correctamente`,
    href: "/transfers",
  });
}