"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cache = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const env_1 = require("./env");
const memoryCache = new Map();
const MEMORY_CACHE_MAX_KEYS = 1000;
const redis = env_1.env.REDIS_URL
    ? new ioredis_1.default(env_1.env.REDIS_URL, {
        lazyConnect: true,
        maxRetriesPerRequest: 1
    })
    : null;
if (redis) {
    redis.connect().catch(() => undefined);
}
exports.cache = {
    async get(key) {
        if (redis?.status === "ready") {
            return redis.get(key);
        }
        const hit = memoryCache.get(key);
        if (!hit)
            return null;
        if (Date.now() > hit.expiresAt) {
            memoryCache.delete(key);
            return null;
        }
        return hit.value;
    },
    async set(key, value, ttlSeconds) {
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
    async del(key) {
        if (redis?.status === "ready") {
            await redis.del(key);
            return;
        }
        memoryCache.delete(key);
    }
};
