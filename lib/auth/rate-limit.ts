export const AUTH_RATE_LIMIT_MAX = 5;
export const AUTH_RATE_LIMIT_WINDOW_MS = 60_000;

const failureBuckets = new Map<string, number[]>();
const attemptBuckets = new Map<string, number[]>();

function pruneWindow(timestamps: number[], windowMs: number, now: number): number[] {
  return timestamps.filter((ts) => now - ts < windowMs);
}

export function checkLoginRateLimit(
  key: string,
  maxFailures: number = AUTH_RATE_LIMIT_MAX,
  windowMs: number = AUTH_RATE_LIMIT_WINDOW_MS
): { allowed: boolean; retryAfterSeconds: number; remaining: number } {
  const now = Date.now();
  const valid = pruneWindow(failureBuckets.get(key) ?? [], windowMs, now);
  failureBuckets.set(key, valid);

  if (valid.length >= maxFailures) {
    const oldest = valid[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, maxFailures - valid.length),
  };
}

export function recordFailedAuthAttempt(
  key: string,
  windowMs: number = AUTH_RATE_LIMIT_WINDOW_MS
): number {
  const now = Date.now();
  const valid = pruneWindow(failureBuckets.get(key) ?? [], windowMs, now);
  valid.push(now);
  failureBuckets.set(key, valid);
  return valid.length;
}

export function clearFailedAuthAttempts(key: string): void {
  failureBuckets.delete(key);
}

export function checkAndRecordRequestRateLimit(
  key: string,
  maxRequests: number = 10,
  windowMs: number = AUTH_RATE_LIMIT_WINDOW_MS
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const valid = pruneWindow(attemptBuckets.get(key) ?? [], windowMs, now);

  if (valid.length >= maxRequests) {
    const oldest = valid[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    attemptBuckets.set(key, valid);
    return { allowed: false, retryAfterSeconds };
  }

  valid.push(now);
  attemptBuckets.set(key, valid);
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Deterministic reset helper for unit/security rate-limit tests.
 */
export function resetAuthRateLimits(): void {
  failureBuckets.clear();
  attemptBuckets.clear();
}
