import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { listWebhooks, registerWebhook, deleteWebhook } from "@/modules/webhooks/service";

export async function GET() {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;

  try {
    const webhooks = await listWebhooks(orgId);
    return NextResponse.json({ webhooks });
  } catch (error) {
    console.error("Error fetching webhooks:", error);
    return NextResponse.json({ error: "Error al obtener webhooks" }, { status: 500 });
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
    const { url, events, secret } = body;

    if (!url || !events || !Array.isArray(events)) {
      return NextResponse.json({ error: "URL y eventos son requeridos" }, { status: 400 });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return NextResponse.json({ error: "URL inválida" }, { status: 400 });
    }

    const webhook = await registerWebhook({
      orgId,
      url,
      events,
      secret,
      active: true,
    });

    return NextResponse.json({ webhook });
  } catch (error) {
    console.error("Error creating webhook:", error);
    return NextResponse.json({ error: "Error al crear webhook" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;
  const { searchParams } = new URL(request.url);
  const webhookId = searchParams.get("id");

  if (!webhookId) {
    return NextResponse.json({ error: "ID de webhook requerido" }, { status: 400 });
  }

  try {
    const deleted = await deleteWebhook(orgId, webhookId);
    if (!deleted) {
      return NextResponse.json({ error: "Webhook no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting webhook:", error);
    return NextResponse.json({ error: "Error al eliminar webhook" }, { status: 500 });
  }
}