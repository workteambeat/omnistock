import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined;
  redisEnabled: boolean;
};

// Check if Redis should be enabled
function isRedisEnabled(): boolean {
  if (process.env.REDIS_DISABLED === "true") return false;
  if (process.env.NODE_ENV === "test") return false;
  return !!process.env.REDIS_URL;
}

export function getRedisClient(): Redis | null {
  if (!isRedisEnabled()) return null;

  if (!globalForRedis.redis) {
    const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";

    globalForRedis.redis = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 3) return null; // Stop retrying
        return Math.min(times * 200, 2000);
      },
      enableReadyCheck: true,
      lazyConnect: true,
      connectTimeout: 10000,
      commandTimeout: 5000,
    });

    globalForRedis.redis.on("error", (err) => {
      // Only log if not a connection refused error (expected in some environments)
      if (!err.message.includes("ECONNREFUSED")) {
        console.error("[Redis] Connection error:", err.message);
      }
    });

    globalForRedis.redis.on("connect", () => {
      console.log("[Redis] Connected");
    });

    globalForRedis.redis.on("ready", () => {
      console.log("[Redis] Ready");
    });
  }

  return globalForRedis.redis;
}

export async function connectRedis(): Promise<void> {
  const client = getRedisClient();
  if (client && client.status === "wait") {
    await client.connect();
  }
}

export async function disconnectRedis(): Promise<void> {
  if (globalForRedis.redis) {
    await globalForRedis.redis.quit();
    globalForRedis.redis = undefined;
  }
}

// Cache helpers - gracefully handle missing Redis
export async function getCache<T>(key: string): Promise<T | null> {
  try {
    const client = getRedisClient();
    if (!client) return null;
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch {
    // Silently fail if Redis is not available
    return null;
  }
}

export async function setCache<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  try {
    const client = getRedisClient();
    if (!client) return;
    await client.setex(key, ttlSeconds, JSON.stringify(value));
  } catch {
    // Silently fail if Redis is not available
  }
}

export async function deleteCache(key: string): Promise<void> {
  try {
    const client = getRedisClient();
    if (!client) return;
    await client.del(key);
  } catch {
    // Silently fail if Redis is not available
  }
}

export async function deleteCachePattern(pattern: string): Promise<void> {
  try {
    const client = getRedisClient();
    if (!client) return;
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
  } catch {
    // Silently fail if Redis is not available
  }
}

// Rate limiting helper
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const client = getRedisClient();
  if (!client) {
    // Allow all requests if Redis is not available
    return { allowed: true, remaining: limit, resetAt: Math.floor(Date.now() / 1000) + windowSeconds };
  }

  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - windowSeconds;

  const pipeline = client.multi();
  pipeline.zremrangebyscore(key, 0, windowStart);
  pipeline.zcard(key);
  pipeline.zadd(key, now, `${now}-${Math.random()}`);
  pipeline.expire(key, windowSeconds);

  const results = await pipeline.exec();
  const currentCount = (results?.[1]?.[1] as number) ?? 0;

  return {
    allowed: currentCount < limit,
    remaining: Math.max(0, limit - currentCount),
    resetAt: now + windowSeconds,
  };
}