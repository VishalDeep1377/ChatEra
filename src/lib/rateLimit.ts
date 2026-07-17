/**
 * In-memory sliding-window rate limiter.
 * Free - no external service needed.
 * Defaults: 30 requests per 60-second window per user.
 */

interface RateWindow {
  timestamps: number[];
}

const store = new Map<string, RateWindow>();

export function checkRateLimit(
  userId: string,
  limit = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number; resetInMs: number } {
  const now = Date.now();
  const entry = store.get(userId) ?? { timestamps: [] };

  // Drop timestamps outside the current window
  entry.timestamps = entry.timestamps.filter(t => now - t < windowMs);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0];
    const resetInMs = windowMs - (now - oldest);
    store.set(userId, entry);
    return { allowed: false, remaining: 0, resetInMs };
  }

  entry.timestamps.push(now);
  store.set(userId, entry);
  return {
    allowed: true,
    remaining: limit - entry.timestamps.length,
    resetInMs: 0,
  };
}
