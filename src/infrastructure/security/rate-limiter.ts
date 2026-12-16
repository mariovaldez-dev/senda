interface RateLimitBucket {
  readonly count: number;
  readonly resetAt: number;
}

const buckets = new Map<string, RateLimitBucket>();

/**
 * In-memory sliding-window rate limiter for sensitive API routes.
 */
export function checkRateLimit(params: {
  readonly key: string;
  readonly maxRequests: number;
  readonly windowMs: number;
}): { readonly allowed: boolean; readonly retryAfterSeconds: number } {
  const now = Date.now();
  const current = buckets.get(params.key);

  if (!current || now > current.resetAt) {
    buckets.set(params.key, {
      count: 1,
      resetAt: now + params.windowMs,
    });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (current.count >= params.maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  buckets.set(params.key, {
    count: current.count + 1,
    resetAt: current.resetAt,
  });
  return { allowed: true, retryAfterSeconds: 0 };
}
