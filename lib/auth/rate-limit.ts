import prisma, { withDbRetry } from "@/lib/prisma";
import { maskPhonePublic } from "@/lib/validation/donation";

export const AUTH_RATE_LIMIT_MAX = 5;
export const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const LOGIN_IP_RATE_LIMIT_MAX = 15;
export const OTP_VERIFY_FAIL_LIMIT = 6; // Allows 5 guesses (invalidating OTP on #5) & locks out >= 6 failures
export const OTP_REQUEST_WINDOW_MAX = 5;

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
 * Clears ONLY the fast in-memory rate-limit maps (useful for simulating serverless cold starts).
 */
export function resetInMemoryRateLimits(): void {
  failureBuckets.clear();
  attemptBuckets.clear();
}

/**
 * Deterministic reset helper for unit/security rate-limit tests.
 */
export function resetAuthRateLimits(): void {
  resetInMemoryRateLimits();
}

function getWindowRetrySeconds(oldestMs: number | undefined, windowMs: number): number {
  if (!oldestMs) return Math.ceil(windowMs / 1000);
  return Math.max(1, Math.ceil((oldestMs + windowMs - Date.now()) / 1000));
}

/**
 * Dual-layer persistent Login Shield:
 * 1) Fast in-memory sliding-window guard (5 failed attempts/identifier OR 15 requests/IP in 15 min)
 * 2) Neon PostgreSQL AuditLog lookup across serverless cold starts (`LOGIN_FAILED` count in 15 min)
 */
export async function checkPersistentLoginLockout(params: {
  identifier: string;
  clientIp: string;
  rateKey?: string;
}): Promise<{ allowed: boolean; retryAfterSeconds: number; reason?: string }> {
  const idKey = params.rateKey ?? `login-id:${params.identifier || "invalid"}`;
  const memIdCheck = checkLoginRateLimit(
    idKey,
    AUTH_RATE_LIMIT_MAX,
    AUTH_RATE_LIMIT_WINDOW_MS
  );
  if (!memIdCheck.allowed) {
    return {
      allowed: false,
      retryAfterSeconds: memIdCheck.retryAfterSeconds,
      reason: "MEMORY_IDENTIFIER_LOCKOUT",
    };
  }

  const memIpCheck = checkAndRecordRequestRateLimit(
    `login-ip:${params.clientIp}`,
    LOGIN_IP_RATE_LIMIT_MAX,
    AUTH_RATE_LIMIT_WINDOW_MS
  );
  if (!memIpCheck.allowed) {
    return {
      allowed: false,
      retryAfterSeconds: memIpCheck.retryAfterSeconds,
      reason: "MEMORY_IP_LOCKOUT",
    };
  }

  if (!params.identifier && (!params.clientIp || params.clientIp === "local")) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const windowStart = new Date(Date.now() - AUTH_RATE_LIMIT_WINDOW_MS);

  try {
    const [sameIpIdCount, globalIdCount, ipCount] = await withDbRetry(() =>
      Promise.all([
        params.identifier
          ? prisma.auditLog.count({
              where: {
                action: "LOGIN_FAILED",
                targetId: params.identifier,
                ipAddress: params.clientIp,
                createdAt: { gte: windowStart },
              },
            })
          : Promise.resolve(0),
        params.identifier
          ? prisma.auditLog.count({
              where: {
                action: "LOGIN_FAILED",
                targetId: params.identifier,
                createdAt: { gte: windowStart },
              },
            })
          : Promise.resolve(0),
        params.clientIp && params.clientIp !== "local"
          ? prisma.auditLog.count({
              where: {
                action: "LOGIN_FAILED",
                ipAddress: params.clientIp,
                createdAt: { gte: windowStart },
              },
            })
          : Promise.resolve(0),
      ])
    );

    if (
      sameIpIdCount >= AUTH_RATE_LIMIT_MAX ||
      globalIdCount >= AUTH_RATE_LIMIT_MAX + 3 ||
      ipCount >= LOGIN_IP_RATE_LIMIT_MAX
    ) {
      await prisma.auditLog
        .create({
          data: {
            actorId: null,
            actorRole: "ANONYMOUS",
            action: "LOGIN_LOCKED_OUT",
            targetType: "User",
            targetId: params.identifier || "anonymous",
            ipAddress: params.clientIp,
            metadata: { sameIpIdCount, globalIdCount, ipCount },
          },
        })
        .catch(() => {});

      return {
        allowed: false,
        retryAfterSeconds: getWindowRetrySeconds(
          Date.now() - AUTH_RATE_LIMIT_WINDOW_MS + 60_000,
          AUTH_RATE_LIMIT_WINDOW_MS
        ),
        reason: "PERSISTENT_DB_LOCKOUT",
      };
    }
  } catch {
    // Allow main login route handler DB retry/error response if Neon itself is unreachable
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Records a failed login attempt in both in-memory buckets and persistent Neon `AuditLog`.
 */
export async function recordPersistentLoginFailure(params: {
  rateKey: string;
  identifier: string;
  clientIp: string;
  roleTab: string;
}): Promise<number> {
  const count = recordFailedAuthAttempt(
    params.rateKey,
    AUTH_RATE_LIMIT_WINDOW_MS
  );

  await withDbRetry(() =>
    prisma.auditLog.create({
      data: {
        actorId: null,
        actorRole: "ANONYMOUS",
        action: "LOGIN_FAILED",
        targetType: "User",
        targetId: params.identifier || "invalid",
        ipAddress: params.clientIp,
        metadata: { roleTab: params.roleTab, attemptCount: count },
      },
    })
  ).catch(() => {});

  if (count >= AUTH_RATE_LIMIT_MAX) {
    await prisma.auditLog
      .create({
        data: {
          actorId: null,
          actorRole: "ANONYMOUS",
          action: "LOGIN_LOCKED_OUT",
          targetType: "User",
          targetId: params.identifier || "invalid",
          ipAddress: params.clientIp,
          metadata: { roleTab: params.roleTab, trigger: "THRESHOLD_REACHED" },
        },
      })
      .catch(() => {});
  }

  return count;
}

/**
 * Dual-layer rate guard for OTP verification, resend, and Guardian activation requests.
 */
export async function checkPersistentOtpGuard(params: {
  kind: "OTP_VERIFY" | "OTP_RESEND" | "ACTIVATE_REQUEST" | "ACTIVATE_CONFIRM";
  clientIp: string;
}): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const windowMs = AUTH_RATE_LIMIT_WINDOW_MS;

  if (params.kind === "OTP_VERIFY" || params.kind === "ACTIVATE_CONFIRM") {
    const failMem = checkLoginRateLimit(
      `otp-fail:${params.clientIp}`,
      OTP_VERIFY_FAIL_LIMIT,
      windowMs
    );
    if (!failMem.allowed) {
      return { allowed: false, retryAfterSeconds: failMem.retryAfterSeconds };
    }

    const burstMem = checkAndRecordRequestRateLimit(
      `otp-req:${params.clientIp}`,
      20,
      windowMs
    );
    if (!burstMem.allowed) {
      return { allowed: false, retryAfterSeconds: burstMem.retryAfterSeconds };
    }

    if (params.clientIp && params.clientIp !== "local") {
      try {
        const since = new Date(Date.now() - windowMs);
        const failCount = await withDbRetry(() =>
          prisma.auditLog.count({
            where: {
              action: { in: ["OTP_FAILED_ATTEMPT", "ACTIVATION_OTP_FAILED"] },
              ipAddress: params.clientIp,
              createdAt: { gte: since },
            },
          })
        );
        if (failCount >= OTP_VERIFY_FAIL_LIMIT) {
          return { allowed: false, retryAfterSeconds: 900 };
        }
      } catch {
        // Fall through cleanly if DB fails so main handler logs exact error
      }
    }

    return { allowed: true, retryAfterSeconds: 0 };
  }

  // OTP_RESEND or ACTIVATE_REQUEST: max 5 per 15 min per IP
  const reqMem = checkAndRecordRequestRateLimit(
    `${params.kind}:${params.clientIp}`,
    OTP_REQUEST_WINDOW_MAX,
    windowMs
  );
  if (!reqMem.allowed) {
    return { allowed: false, retryAfterSeconds: reqMem.retryAfterSeconds };
  }

  if (params.clientIp && params.clientIp !== "local") {
    try {
      const since = new Date(Date.now() - windowMs);
      const actions =
        params.kind === "ACTIVATE_REQUEST"
          ? ["GUARDIAN_ACTIVATION_OTP_SENT", "GUARDIAN_ACTIVATION_MISMATCH"]
          : ["LOGIN_OTP_RESENT"];

      const reqCount = await withDbRetry(() =>
        prisma.auditLog.count({
          where: {
            action: { in: actions },
            ipAddress: params.clientIp,
            createdAt: { gte: since },
          },
        })
      );
      if (reqCount >= OTP_REQUEST_WINDOW_MAX) {
        return { allowed: false, retryAfterSeconds: 900 };
      }
    } catch {
      // Safe fallback
    }
  }

  void maskPhonePublic;
  return { allowed: true, retryAfterSeconds: 0 };
}
