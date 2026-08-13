import "server-only";

/**
 * Fixed-window rate limiter, in-memory, single Node process.
 *
 * This is a stopgap for the current single-instance deployment, not a
 * production-grade limiter: state lives in a module-level Map, so it's
 * invisible across multiple server instances/serverless invocations and
 * resets on every deploy/restart. Before deploying behind a load balancer
 * or to a serverless platform that runs more than one instance, replace
 * this with a shared store (Upstash/Redis-backed limiting, e.g.
 * `@upstash/ratelimit`) keyed the same way. Until then, this still stops
 * the easy case — a single script hammering one endpoint from one process
 * reachable through one instance — which is the realistic threat for a
 * demo/early-stage deployment.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_TRACKED_KEYS = 50_000; // bound worst-case memory if many distinct keys show up (e.g. many IPs)

export type RateLimitResult = { allowed: boolean; retryAfterMs: number };

/** Returns whether `key` is still under `limit` attempts within the current `windowMs` window, and records this attempt if so. */
export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > MAX_TRACKED_KEYS) pruneExpired(now);
    return { allowed: true, retryAfterMs: 0 };
  }

  if (existing.count >= limit) {
    return { allowed: false, retryAfterMs: existing.resetAt - now };
  }

  existing.count += 1;
  return { allowed: true, retryAfterMs: 0 };
}

function pruneExpired(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}
