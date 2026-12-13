import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { getWebhook, updateWebhook, deleteWebhook, getDeliveryHistory } from "@/modules/webhooks/service";
import { z } from "zod";
import type { WebhookDelivery } from "@/modules/webhooks/service";

const updateWebhookSchema = z.object({
  url: z.string().url().optional(),
  events: z.array(z.string()).optional(),
  secret: z.string().optional(),
  active: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const includeDeliveries = searchParams.get("deliveries") === "true";

  try {
    const webhook = await getWebhook(orgId, id);
    if (!webhook) {
      return NextResponse.json({ error: "Webhook no encontrado" }, { status: 404 });
    }

    let deliveries: WebhookDelivery[] = [];
    if (includeDeliveries) {
      deliveries = await getDeliveryHistory(orgId, id, 50);
    }

    return NextResponse.json({ webhook, deliveries });
  } catch (error) {
    console.error("Error fetching webhook:", error);
    return NextResponse.json({ error: "Error al obtener webhook" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;
  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = updateWebhookSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });
    }

    // Validate URL if provided
    if (parsed.data.url) {
      try {
        new URL(parsed.data.url);
      } catch {
        return NextResponse.json({ error: "URL inválida" }, { status: 400 });
      }
    }

    const webhook = await updateWebhook(orgId, id, parsed.data);
    if (!webhook) {
      return NextResponse.json({ error: "Webhook no encontrado" }, { status: 404 });
    }

    return NextResponse.json({ webhook });
  } catch (error) {
    console.error("Error updating webhook:", error);
    return NextResponse.json({ error: "Error al actualizar webhook" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;
  const { id } = await params;

  try {
    const deleted = await deleteWebhook(orgId, id);
    if (!deleted) {
      return NextResponse.json({ error: "Webhook no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting webhook:", error);
    return NextResponse.json({ error: "Error al eliminar webhook" }, { status: 500 });
  }
}