import type { LoginTabKey } from "@/lib/validation/auth";

export const SESSION_COOKIE_NAME = "jamia_session";
export const DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
export const CHALLENGE_TTL_SECONDS = 60 * 5; // 5 minutes

export interface SessionPayload {
  userId: string;
  role: string;
  portalPath: string;
  nameBn: string;
  maskedPhone: string;
  iat: number;
  exp: number;
}

export interface ChallengePayload {
  otpId: string;
  userId: string;
  role: string;
  tab: LoginTabKey;
  iat: number;
  exp: number;
}

export interface ActivationPayload {
  otpId: string;
  userId: string;
  studentId: string;
  rollNumber: string;
  purpose: "GUARDIAN_ACTIVATION";
  iat: number;
  exp: number;
}

function resolveAuthSecret(overrideSecret?: string): string {
  if (overrideSecret && overrideSecret.length >= 16) {
    return overrideSecret;
  }
  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be configured in production");
  }
  return "jamia-madrasa-dev-session-secret-key-2026-hmac";
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(b64u: string): Uint8Array | null {
  if (!b64u || !/^[A-Za-z0-9\-_]+$/.test(b64u)) return null;
  const pad = b64u.length % 4 === 0 ? "" : "=".repeat(4 - (b64u.length % 4));
  const b64 = b64u.replace(/-/g, "+").replace(/_/g, "/") + pad;
  try {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function signPayloadObject<T extends object>(
  payload: T,
  secretOverride?: string
): Promise<string> {
  const secret = resolveAuthSecret(secretOverride);
  const encodedPayload = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sigBuf = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(encodedPayload)
  );
  const encodedSig = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${encodedPayload}.${encodedSig}`;
}

async function verifyPayloadToken<T extends { exp?: number }>(
  token: string | null | undefined,
  options?: { secret?: string; nowSec?: number }
): Promise<T | null> {
  if (typeof token !== "string" || token.length === 0) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, encodedSig] = parts;
  const sigBytes = base64UrlToBytes(encodedSig);
  const payloadBytes = base64UrlToBytes(encodedPayload);
  if (!sigBytes || !payloadBytes) return null;

  try {
    const secret = resolveAuthSecret(options?.secret);
    const key = await importHmacKey(secret);
    const validSig = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(encodedPayload)
    );
    if (!validSig) return null;

    const parsed = JSON.parse(decoder.decode(payloadBytes)) as T;
    if (!parsed || typeof parsed !== "object") return null;

    const nowSec = options?.nowSec ?? Math.floor(Date.now() / 1000);
    if (typeof parsed.exp !== "number" || nowSec >= parsed.exp) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function signSessionToken(
  input: Omit<SessionPayload, "iat" | "exp">,
  options?: { secret?: string; nowSec?: number; ttlSec?: number }
): Promise<string> {
  const iat = options?.nowSec ?? Math.floor(Date.now() / 1000);
  const exp = iat + (options?.ttlSec ?? DEFAULT_SESSION_TTL_SECONDS);
  const payload: SessionPayload = {
    userId: input.userId,
    role: input.role,
    portalPath: input.portalPath,
    nameBn: input.nameBn,
    maskedPhone: input.maskedPhone,
    iat,
    exp,
  };
  return signPayloadObject(payload, options?.secret);
}

export async function verifySessionToken(
  token: string | null | undefined,
  options?: { secret?: string; nowSec?: number }
): Promise<SessionPayload | null> {
  const parsed = await verifyPayloadToken<SessionPayload>(token, options);
  if (
    !parsed ||
    typeof parsed.userId !== "string" ||
    typeof parsed.role !== "string" ||
    typeof parsed.portalPath !== "string" ||
    typeof parsed.iat !== "number"
  ) {
    return null;
  }
  return parsed;
}

export async function signChallengeToken(
  input: Omit<ChallengePayload, "iat" | "exp">,
  options?: { secret?: string; nowSec?: number; ttlSec?: number }
): Promise<string> {
  const iat = options?.nowSec ?? Math.floor(Date.now() / 1000);
  const exp = iat + (options?.ttlSec ?? CHALLENGE_TTL_SECONDS);
  const payload: ChallengePayload = {
    otpId: input.otpId,
    userId: input.userId,
    role: input.role,
    tab: input.tab,
    iat,
    exp,
  };
  return signPayloadObject(payload, options?.secret);
}

export async function verifyChallengeToken(
  token: string | null | undefined,
  options?: { secret?: string; nowSec?: number }
): Promise<ChallengePayload | null> {
  const parsed = await verifyPayloadToken<ChallengePayload>(token, options);
  if (
    !parsed ||
    typeof parsed.otpId !== "string" ||
    typeof parsed.userId !== "string" ||
    typeof parsed.role !== "string" ||
    typeof parsed.tab !== "string"
  ) {
    return null;
  }
  return parsed;
}

export async function signActivationToken(
  input: Omit<ActivationPayload, "purpose" | "iat" | "exp">,
  options?: { secret?: string; nowSec?: number; ttlSec?: number }
): Promise<string> {
  const iat = options?.nowSec ?? Math.floor(Date.now() / 1000);
  const exp = iat + (options?.ttlSec ?? CHALLENGE_TTL_SECONDS);
  const payload: ActivationPayload = {
    otpId: input.otpId,
    userId: input.userId,
    studentId: input.studentId,
    rollNumber: input.rollNumber,
    purpose: "GUARDIAN_ACTIVATION",
    iat,
    exp,
  };
  return signPayloadObject(payload, options?.secret);
}

export async function verifyActivationToken(
  token: string | null | undefined,
  options?: { secret?: string; nowSec?: number }
): Promise<ActivationPayload | null> {
  const parsed = await verifyPayloadToken<ActivationPayload>(token, options);
  if (
    !parsed ||
    parsed.purpose !== "GUARDIAN_ACTIVATION" ||
    typeof parsed.otpId !== "string" ||
    typeof parsed.userId !== "string" ||
    typeof parsed.studentId !== "string" ||
    typeof parsed.rollNumber !== "string"
  ) {
    return null;
  }
  return parsed;
}

export function buildSessionCookieOptions(options?: {
  isProd?: boolean;
  maxAge?: number;
}) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: options?.isProd ?? process.env.NODE_ENV === "production",
    maxAge: options?.maxAge ?? DEFAULT_SESSION_TTL_SECONDS,
  };
}

export function buildClearedCookieOptions(options?: { isProd?: boolean }) {
  return buildSessionCookieOptions({
    isProd: options?.isProd,
    maxAge: 0,
  });
}
