import { requireUser } from "@/lib/auth/require-user";
import { Queue } from "bullmq";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
const connection = { url: redisUrl };

export const dynamic = "force-dynamic";

export async function GET(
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
  const counts = await q.getJobCounts("waiting", "active", "completed", "failed", "delayed");
  await q.close();

  return new Response(JSON.stringify(counts), {
    headers: { "Content-Type": "application/json" },
  });
}