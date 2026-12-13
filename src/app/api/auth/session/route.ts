import { requireUser } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireUser();
  if (!session) {
    return new Response(JSON.stringify(null), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return new Response(JSON.stringify(session), {
    headers: { "Content-Type": "application/json" },
  });
}