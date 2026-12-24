import { Redis } from 'ioredis';

function isRedisDisabled(): boolean {
  if (process.env.REDIS_DISABLED === 'true') return true;
  if (process.env.NODE_ENV === 'test') return true;
  return !process.env.REDIS_URL;
}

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
  if (isRedisDisabled()) return; // sin Redis (tests/dev sin redis): pub/sub es opcional
  const redis = getRedis();
  const channelName = CHANNELS[channel](orgId);
  const event: SSEEvent = {
    type,
    channel: channelName,
    payload,
    timestamp: new Date().toISOString(),
    orgId,
  };
  try {
    // Timeout para que un Redis caído no cuelgue el flujo de negocio
    await Promise.race([
      redis.publish(channelName, JSON.stringify(event)),
      new Promise((_, reject) => setTimeout(() => reject(new Error('redis publish timeout')), 2000)),
    ]);
  } catch (err) {
    console.error('[SSE] publishEvent failed:', err instanceof Error ? err.message : err);
  }
}

export async function subscribeToChannel(
  channel: string,
  handler: (event: SSEEvent) => void
): Promise<() => Promise<void>> {
  if (isRedisDisabled()) {
    return async () => {};
  }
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