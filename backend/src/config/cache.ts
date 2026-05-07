import Redis from "ioredis";
import { env } from "./env";

type CacheValue = {
  value: string;
  expiresAt: number;
};

const memoryCache = new Map<string, CacheValue>();
const MEMORY_CACHE_MAX_KEYS = 1000;

const redis = env.REDIS_URL
  ? new Redis(env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1
    })
  : null;

if (redis) {
  redis.connect().catch(() => undefined);
}

export const cache = {
  async get(key: string) {
    if (redis?.status === "ready") {
      return redis.get(key);
    }

    const hit = memoryCache.get(key);
    if (!hit) return null;
    if (Date.now() > hit.expiresAt) {
      memoryCache.delete(key);
      return null;
    }
    return hit.value;
  },

  async set(key: string, value: string, ttlSeconds: number) {
    if (redis?.status === "ready") {
      await redis.set(key, value, "EX", ttlSeconds);
      return;
    }

    for (const [cacheKey, cacheValue] of memoryCache) {
      if (Date.now() > cacheValue.expiresAt) {
        memoryCache.delete(cacheKey);
      }
    }

    if (memoryCache.size >= MEMORY_CACHE_MAX_KEYS) {
      const oldestKey = memoryCache.keys().next().value;
      if (oldestKey) {
        memoryCache.delete(oldestKey);
      }
    }

    memoryCache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000
    });
  },

  async del(key: string) {
    if (redis?.status === "ready") {
      await redis.del(key);
      return;
    }

    memoryCache.delete(key);
  }
};
