import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser, unauthorized } from "@/lib/auth/require-user";
import { db } from "@/lib/db/client";
import { organizations } from "@/lib/db/schema";

export const runtime = "nodejs";

const patchSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  currency: z.string().length(3).optional(),
  timezone: z.string().min(1).optional(),
  locale: z.enum(["es", "en"]).optional(),
  businessType: z.string().min(1).optional(),
  allowNegativeStock: z.boolean().optional(),
});

export async function GET() {
  const session = await requireUser();
  if (!session) return unauthorized();
  return NextResponse.json(session.organization);
}

export async function PATCH(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  const [updated] = await db
    .update(organizations)
    .set(parsed.data)
    .where(eq(organizations.id, session.organization.id))
    .returning();
  return NextResponse.json(updated);
}
