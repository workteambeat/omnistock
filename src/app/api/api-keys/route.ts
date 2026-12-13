import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { createApiKey, listApiKeys } from "@/modules/api-keys/service";
import { z } from "zod";

const createApiKeySchema = z.object({
  name: z.string().min(1).max(100),
  permissions: z.array(z.string()).optional(),
  expiresAt: z.string().datetime().optional(),
});

export async function GET() {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;

  try {
    const keys = await listApiKeys(orgId);
    // Don't return the hash
    return NextResponse.json({ apiKeys: keys });
  } catch (error) {
    console.error("Error fetching API keys:", error);
    return NextResponse.json({ error: "Error al obtener API keys" }, { status: 500 });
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
    const parsed = createApiKeySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });
    }

    const { name, permissions, expiresAt } = parsed.data;
    const apiKey = await createApiKey({
      orgId,
      name,
      permissions,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    });

    // Return the secret only on creation
    return NextResponse.json({ apiKey }, { status: 201 });
  } catch (error) {
    console.error("Error creating API key:", error);
    return NextResponse.json({ error: "Error al crear API key" }, { status: 500 });
  }
}