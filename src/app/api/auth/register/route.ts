import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { rateLimit } from "@/lib/auth/rate-limit";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { organizations, users } from "@/lib/db/schema";
import { fieldErrors, registerSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`register:${ip}`, 3)) {
    return NextResponse.json({ error: "Demasiados intentos. Intenta de nuevo en 15 minutos." }, { status: 429 });
  }

  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", fields: fieldErrors(parsed.error) }, { status: 400 });
  }

  const input = parsed.data;
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
  if (existing.length > 0) {
    return NextResponse.json({ error: "Ese correo ya está registrado" }, { status: 409 });
  }

  const result = await db.transaction(async (tx) => {
    const [org] = await tx.insert(organizations).values({
      name: input.orgName,
      currency: input.currency,
      timezone: input.timezone,
      locale: input.locale,
      businessType: input.businessType,
    }).returning();
    const [user] = await tx.insert(users).values({
      orgId: org.id,
      email: input.email,
      name: input.name,
      passwordHash: await hashPassword(input.password),
      role: "owner",
    }).returning();
    return { org, user };
  });

  await createSession(result.user.id);
  return NextResponse.json({ ok: true, orgId: result.org.id }, { status: 201 });
}
