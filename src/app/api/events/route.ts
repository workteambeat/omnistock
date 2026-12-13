import { requireUser } from "@/lib/auth/require-user";
import { getRedis, CHANNELS, subscribeToChannel } from "@/lib/sse/server";
import { sseConnections } from "@/lib/observability/metrics";
import { logger, createRequestLogger } from "@/lib/observability/logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const reqLogger = createRequestLogger(request.headers.get("x-request-id") || "");
  const session = await requireUser();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const channelsParam = searchParams.get("channels") || "movements,alerts,stock";
  const requestedChannels = channelsParam.split(",").filter(Boolean) as Array<keyof typeof CHANNELS>;

  const validChannels = ["movements", "alerts", "stock", "dashboard"] as const;
  const channels = requestedChannels.filter((c): c is keyof typeof CHANNELS => validChannels.includes(c));

  if (channels.length === 0) {
    return new Response("No valid channels specified", { status: 400 });
  }

  const orgId = session.user.orgId;

  sseConnections.inc({ org_id: orgId });

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const subscribers: Array<() => Promise<void>> = [];

      const sendEvent = (channel: string, event: { type: string; payload: unknown; timestamp: string }) => {
        const data = `event: ${channel}\ndata: ${JSON.stringify({ ...event, channel, orgId })}\n\n`;
        controller.enqueue(encoder.encode(data));
      };

      sendEvent("connected", { type: "connected", payload: { channels }, timestamp: new Date().toISOString() });

      for (const channelKey of channels) {
        const channelName = CHANNELS[channelKey](orgId);
        const unsubscribe = await subscribeToChannel(channelName, (event) => {
          sendEvent(channelKey, { type: event.type, payload: event.payload, timestamp: event.timestamp });
        });
        subscribers.push(unsubscribe);
      }

      const heartbeat = setInterval(() => {
        sendEvent("heartbeat", { type: "heartbeat", payload: {}, timestamp: new Date().toISOString() });
      }, 30000);

      request.signal.addEventListener("abort", async () => {
        clearInterval(heartbeat);
        await Promise.all(subscribers.map((unsub) => unsub()));
        sseConnections.dec({ org_id: orgId });
        controller.close();
      });
    },
  });

  reqLogger.info({ orgId, channels }, "SSE connection established");

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}