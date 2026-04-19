import Redis from "ioredis";
import { env } from "../config/env.js";
import { log } from "../config/logger.js";

let mode = "memory";
let redis = null;
const mem = new Map(); // key -> { value, expiresAt }

export async function initCache() {
  try {
    const client = new Redis(env.redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 800,
    });
    await client.connect();
    await client.ping();
    redis = client;
    mode = "redis";
    log.ok(`Cache: redis @ ${env.redisUrl}`);
  } catch (err) {
    mode = "memory";
    log.warn(`Cache: redis unavailable (${err.code || err.message}) — using in-memory`);
  }
}

export function cacheMode() {
  return mode;
}

export async function cacheGet(key) {
  if (mode === "redis") {
    const v = await redis.get(key);
    return v ? JSON.parse(v) : null;
  }
  const rec = mem.get(key);
  if (!rec) return null;
  if (rec.expiresAt && rec.expiresAt < Date.now()) {
    mem.delete(key);
    return null;
  }
  return rec.value;
}

export async function cacheSet(key, value, ttlSec) {
  if (mode === "redis") {
    if (ttlSec) await redis.set(key, JSON.stringify(value), "EX", ttlSec);
    else await redis.set(key, JSON.stringify(value));
    return;
  }
  mem.set(key, {
    value,
    expiresAt: ttlSec ? Date.now() + ttlSec * 1000 : 0,
  });
}

export function getRedisClient() {
  return redis;
}
