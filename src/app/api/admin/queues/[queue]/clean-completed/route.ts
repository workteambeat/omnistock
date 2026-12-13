import { requireUser } from "@/lib/auth/require-user";
import { Queue } from "bullmq";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
const connection = { url: redisUrl };

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ queue: string }> }
) {
  const session = await requireUser();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  if (!["owner", "admin"].includes(session.user.role)) {
    return new Response("Forbidden", { status: 403 });
  }

  const { queue } = await params;
  const validQueues = ["reports", "webhooks", "alerts", "emails", "sync"];

  if (!validQueues.includes(queue)) {
    return new Response("Invalid queue", { status: 400 });
  }

  const q = new Queue(queue, { connection });
  // Clean completed jobs older than 24 hours (86400000 ms)
  await q.clean(86400000, 1000, "completed");
  await q.close();

  return new Response(JSON.stringify({ success: true, message: `Completed jobs in ${queue} cleaned` }), {
    headers: { "Content-Type": "application/json" },
  });
}