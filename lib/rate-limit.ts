type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const memoryStore = new Map<string, RateLimitBucket>();

export function enforceRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = memoryStore.get(key);

  if (!current || current.resetAt <= now) {
    memoryStore.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
    return { success: true, remaining: limit - 1 };
  }

  if (current.count >= limit) {
    return { success: false, remaining: 0, retryAfterMs: current.resetAt - now };
  }

  current.count += 1;
  memoryStore.set(key, current);
  return { success: true, remaining: limit - current.count };
}
