import { Redis } from "ioredis";

let redisClient: Redis | null = null;

/** Returns a lazy-connected Redis client when REDIS_URL is configured. */
export function getRedis(): Redis | null {
  if (redisClient) return redisClient;

  const url = process.env.REDIS_URL;
  if (!url) return null;

  redisClient = new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
  });

  redisClient.on("error", (err) => {
    console.warn("Redis connection warning:", err.message);
  });

  return redisClient;
}

export async function closeRedis(): Promise<void> {
  if (!redisClient) return;
  await redisClient.quit().catch(() => undefined);
  redisClient = null;
}
