import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_TTL_SECONDS = 300; // 5 minutes
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

function resolveOtpSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    "jamia-madrasa-dev-otp-hmac-key-2026"
  );
}

export function generateNumericOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/**
 * Produces a salted SHA-256 hash (`sha256$<salt>$<digest>`) so plaintext OTPs
 * are NEVER persisted inside Neon PostgreSQL `OtpCode.codeHash`.
 */
export function hashOtp(code: string, customSalt?: string): string {
  const salt = customSalt ?? randomBytes(8).toString("hex");
  const digest = createHash("sha256")
    .update(`${salt}|${code}|${resolveOtpSecret()}`)
    .digest("hex");
  return `sha256$${salt}$${digest}`;
}

export function verifyOtpHash(code: string, storedHash: string): boolean {
  if (!/^\d{6}$/.test(code) || typeof storedHash !== "string") {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "sha256") return false;

  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length !== 64) return false;

  const actualHex = createHash("sha256")
    .update(`${salt}|${code}|${resolveOtpSecret()}`)
    .digest("hex");

  try {
    return timingSafeEqual(
      Buffer.from(actualHex, "hex"),
      Buffer.from(expectedHex, "hex")
    );
  } catch {
    return false;
  }
}

export function isOtpExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return now.getTime() >= expiresAt.getTime();
}

export function isOtpLockedOut(failedAttempts: number): boolean {
  return failedAttempts >= OTP_MAX_ATTEMPTS;
}

export function canResendOtp(
  lastCreatedAt: Date,
  now: Date = new Date()
): { allowed: boolean; waitSeconds: number } {
  const elapsedSec = Math.floor((now.getTime() - lastCreatedAt.getTime()) / 1000);
  if (elapsedSec < OTP_RESEND_COOLDOWN_SECONDS) {
    return {
      allowed: false,
      waitSeconds: Math.max(1, OTP_RESEND_COOLDOWN_SECONDS - elapsedSec),
    };
  }
  return { allowed: true, waitSeconds: 0 };
}

export function evaluateOtpState(params: {
  code: string;
  storedHash: string;
  expiresAt: Date;
  used: boolean;
  failedAttempts: number;
  now?: Date;
}): {
  valid: boolean;
  reason?: "USED" | "EXPIRED" | "LOCKED_OUT" | "MISMATCH";
} {
  if (params.used) {
    return { valid: false, reason: "USED" };
  }
  if (isOtpLockedOut(params.failedAttempts)) {
    return { valid: false, reason: "LOCKED_OUT" };
  }
  if (isOtpExpired(params.expiresAt, params.now)) {
    return { valid: false, reason: "EXPIRED" };
  }
  if (!verifyOtpHash(params.code, params.storedHash)) {
    return { valid: false, reason: "MISMATCH" };
  }
  return { valid: true };
}

export function getSandboxOtpHint(
  rawOtp: string,
  nodeEnvOverride?: string
): string | undefined {
  const effectiveEnv = nodeEnvOverride ?? process.env.NODE_ENV;
  if (effectiveEnv === "production") {
    return undefined;
  }
  if (process.env.SMS_GATEWAY_API_KEY?.trim()) {
    return undefined;
  }
  return rawOtp;
}
