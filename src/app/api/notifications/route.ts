import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { listNotifications, getUnreadCount } from "@/modules/notifications/service";

export async function GET(request: NextRequest) {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;
  const { searchParams } = new URL(request.url);
  const unreadOnly = searchParams.get("unreadOnly") === "true";

  try {
    if (unreadOnly) {
      const count = await getUnreadCount(orgId, session.user.id);
      return NextResponse.json({ count });
    }

    const notifications = await listNotifications(orgId, session.user.id);
    return NextResponse.json({ notifications });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json({ error: "Error al obtener notificaciones" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;

  try {
    const body = await request.json();
    const { action, notificationId } = body;

    const { markAsRead, markAllAsRead } = await import("@/modules/notifications/service");

    if (action === "markAsRead" && notificationId) {
      await markAsRead(orgId, notificationId, session.user.id);
      return NextResponse.json({ success: true });
    }

    if (action === "markAllAsRead") {
      await markAllAsRead(orgId, session.user.id);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
  } catch (error) {
    console.error("Error updating notification:", error);
    return NextResponse.json({ error: "Error al actualizar notificación" }, { status: 500 });
  }
}