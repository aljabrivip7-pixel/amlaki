// Simple in-memory sliding-window rate limiter — fine for v1 single-instance
// deployments. Swap for a Redis/DB-backed limiter when scaling out.

const hits = new Map<string, number[]>();

let lastPrune = Date.now();

function prune(windowMs: number) {
  const now = Date.now();
  if (now - lastPrune < 60_000) return;
  lastPrune = now;
  for (const [key, times] of hits) {
    const fresh = times.filter((t) => now - t < windowMs);
    if (fresh.length === 0) hits.delete(key);
    else hits.set(key, fresh);
  }
}

/**
 * Returns true when the call is allowed, false when rate-limited.
 * Key should combine the action and the client IP, e.g. `login:1.2.3.4`.
 */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  prune(windowMs);
  const now = Date.now();
  const times = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (times.length >= limit) {
    hits.set(key, times);
    return false;
  }
  times.push(now);
  hits.set(key, times);
  return true;
}
