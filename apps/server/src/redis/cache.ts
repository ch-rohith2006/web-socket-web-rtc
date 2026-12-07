
import { redis } from "./index";

// Store data in Redis
export async function setCache(
  key: string,
  value: unknown,
  ttl = 300
): Promise<void> {
  await redis.set(key, JSON.stringify(value), {
    EX: ttl,
  });
}

// Get data from Redis
export async function getCache<T>(
  key: string
): Promise<T | null> {
  const data = await redis.get(key);

  if (!data) return null;

  return JSON.parse(data) as T;
}

// Delete cached data
export async function deleteCache(
  key: string
): Promise<void> {
  await redis.del(key);
}

// Check whether key exists
export async function hasCache(
  key: string
): Promise<boolean> {
  return (await redis.exists(key)) === 1;
}
