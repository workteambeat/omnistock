import { Redis } from 'ioredis';

let redis: Redis | null = null;

export function getRedis(): Redis {
  if (!redis) {
    redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 100, 3000),
      enableReadyCheck: true,
      lazyConnect: true,
    });
  }
  return redis;
}

export async function connectRedis(): Promise<void> {
  const r = getRedis();
  if (r.status === 'wait') {
    await r.connect();
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
    redis = null;
  }
}

export const CHANNELS = {
  movements: (orgId: string) => `org:${orgId}:movements`,
  alerts: (orgId: string) => `org:${orgId}:alerts`,
  stock: (orgId: string) => `org:${orgId}:stock`,
  dashboard: (orgId: string) => `org:${orgId}:dashboard`,
} as const;

export interface SSEEvent {
  type: string;
  channel: string;
  payload: unknown;
  timestamp: string;
  orgId: string;
}

export async function publishEvent(orgId: string, channel: keyof typeof CHANNELS, type: string, payload: unknown): Promise<void> {
  const redis = getRedis();
  const channelName = CHANNELS[channel](orgId);
  const event: SSEEvent = {
    type,
    channel: channelName,
    payload,
    timestamp: new Date().toISOString(),
    orgId,
  };
  await redis.publish(channelName, JSON.stringify(event));
}

export async function subscribeToChannel(
  channel: string,
  handler: (event: SSEEvent) => void
): Promise<() => Promise<void>> {
  const redis = getRedis();
  const subscriber = redis.duplicate();
  await subscriber.subscribe(channel);
  
  subscriber.on('message', (ch, message) => {
    if (ch === channel) {
      try {
        const event = JSON.parse(message) as SSEEvent;
        handler(event);
      } catch (err) {
        console.error('Error parsing SSE event:', err);
      }
    }
  });

  return async () => {
    await subscriber.unsubscribe(channel);
    await subscriber.quit();
  };
}