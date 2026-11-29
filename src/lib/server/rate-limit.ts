/**
 * Sliding-window rate limiter, in-memory per web instance.
 *
 * Honest scope: this protects a single Render web service (and dev) against
 * burst abuse of generation, upload, and verification endpoints. It is NOT a
 * distributed limiter — when the deployment grows to multiple instances or a
 * worker fleet, back this with Redis (the same interface drops in over it).
 */

type Window = { hits: number[] };

const store = new Map<string, Window>();
const MAX_KEYS = 20_000;

function sweep(now: number, windowMs: number) {
  if (store.size <= MAX_KEYS) return;
  for (const [key, win] of store) {
    if (win.hits.length === 0 || now - win.hits[win.hits.length - 1] > windowMs) {
      store.delete(key);
    }
    if (store.size <= MAX_KEYS * 0.8) break;
  }
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function rateLimit(bucket: string, identifier: string, limit: number, windowMs = 60_000): RateLimitResult {
  const now = Date.now();
  sweep(now, windowMs);
  const key = `${bucket}:${identifier}`;
  const win = store.get(key) ?? { hits: [] };
  win.hits = win.hits.filter((t) => now - t < windowMs);
  if (win.hits.length >= limit) {
    store.set(key, win);
    const oldest = win.hits[0];
    return { ok: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)) };
  }
  win.hits.push(now);
  store.set(key, win);
  return { ok: true, remaining: limit - win.hits.length, retryAfterSeconds: 0 };
}

/** Client IP from standard proxy headers (Render passes x-forwarded-for). */
export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

export function tooManyResponse(retryAfterSeconds: number, what = "requests"): Response {
  return new Response(
    JSON.stringify({
      error: `Too many ${what}. Wait ${retryAfterSeconds}s and try again — NEXORA rate-limits per user and per network to keep generation reliable for everyone.`,
      retryAfterSeconds,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    }
  );
}
