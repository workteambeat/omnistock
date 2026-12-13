import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { revokeApiKey } from "@/modules/api-keys/service";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;
  const { id } = await params;

  try {
    const deleted = await revokeApiKey(orgId, id);
    if (!deleted) {
      return NextResponse.json({ error: "API key no encontrada" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error revoking API key:", error);
    return NextResponse.json({ error: "Error al revocar API key" }, { status: 500 });
  }
}