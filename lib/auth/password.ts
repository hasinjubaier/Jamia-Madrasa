import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

export const PASSWORD_MAX_LENGTH = 128;
export const SCRYPT_V2_PREFIX = "enc-scrypt-v2:";
const SCRYPT_KEY_LEN = 64;
const SCRYPT_V1_PARAMS_LEN = 32;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const AES_ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

function resolvePasswordPepper(): string {
  return (
    process.env.PASSWORD_PEPPER?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "jamia-madrasa-dev-password-pepper-2026"
  );
}

function resolvePasswordEncryptionKey(): Buffer {
  const raw =
    process.env.PASSWORD_ENCRYPTION_KEY?.trim() ||
    process.env.PII_ENCRYPTION_KEY?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "jamia-madrasa-fallback-dev-key-32b";

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }

  return createHash("sha256").update(raw, "utf8").digest();
}

function pepperPassword(plain: string): string {
  return createHmac("sha256", resolvePasswordPepper())
    .update(plain, "utf8")
    .digest("hex");
}

/**
 * Hash-then-Encrypt (`enc-scrypt-v2`) password storage:
 * 1. Guards against empty / oversized (>128 chars) CPU DoS passwords.
 * 2. Computes `HMAC-SHA256(pepper, password)` + unique 16-byte salted `scrypt` (N=16384, r=8, p=1, keylen=64).
 * 3. Encrypts the salted hash payload with AES-256-GCM (unique 12-byte IV + 16-byte AuthTag).
 */
export function hashPassword(plain: string, customSalt?: string): string {
  if (typeof plain !== "string" || plain.length === 0 || plain.includes("\x00")) {
    throw new Error("Cannot hash an empty or malformed password");
  }
  if (plain.length > PASSWORD_MAX_LENGTH) {
    throw new Error(
      `Password exceeds maximum permitted length (${PASSWORD_MAX_LENGTH})`
    );
  }

  const salt = customSalt ?? randomBytes(16).toString("hex");
  const peppered = pepperPassword(plain);
  const derived = scryptSync(peppered, salt, SCRYPT_KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  }).toString("hex");

  const innerHash = `scrypt-p2$${salt}$${derived}`;
  const key = resolvePasswordEncryptionKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(AES_ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(innerHash, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${SCRYPT_V2_PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${ciphertext.toString("base64")}`;
}

function verifyLegacyV1Hash(plain: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length % 2 !== 0) {
    return false;
  }
  if (!/^[0-9a-fA-F]+$/.test(expectedHex)) {
    return false;
  }

  try {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (expectedBuf.length === 0 || expectedBuf.length > SCRYPT_V1_PARAMS_LEN * 2) {
      return false;
    }
    const actualBuf = scryptSync(plain, salt, expectedBuf.length);
    if (actualBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

function verifyEncryptedV2Hash(plain: string, storedHash: string): boolean {
  const body = storedHash.slice(SCRYPT_V2_PREFIX.length);
  const parts = body.split(":");
  if (parts.length !== 3) return false;

  const [ivB64, tagB64, cipherB64] = parts;
  if (!ivB64 || !tagB64 || !cipherB64) return false;

  try {
    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(tagB64, "base64");
    const ciphertext = Buffer.from(cipherB64, "base64");

    if (
      iv.length !== IV_BYTES ||
      authTag.length !== AUTH_TAG_BYTES ||
      ciphertext.length === 0
    ) {
      return false;
    }

    const key = resolvePasswordEncryptionKey();
    const decipher = createDecipheriv(AES_ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");

    const hashParts = decrypted.split("$");
    if (hashParts.length !== 3 || hashParts[0] !== "scrypt-p2") {
      return false;
    }

    const [, salt, expectedHex] = hashParts;
    if (!salt || !expectedHex || expectedHex.length !== SCRYPT_KEY_LEN * 2) {
      return false;
    }

    const expectedBuf = Buffer.from(expectedHex, "hex");
    const peppered = pepperPassword(plain);
    const actualBuf = scryptSync(peppered, salt, SCRYPT_KEY_LEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    });

    if (actualBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

/**
 * Constant-time password verification supporting `enc-scrypt-v2` envelopes
 * as well as legacy `v1` `scrypt$` seeded hashes without CPU DoS vulnerability.
 */
export function verifyPassword(plain: string, storedHash: string): boolean {
  if (
    typeof plain !== "string" ||
    plain.length === 0 ||
    plain.length > PASSWORD_MAX_LENGTH ||
    plain.includes("\x00")
  ) {
    return false;
  }
  if (typeof storedHash !== "string" || storedHash.length === 0) {
    return false;
  }

  if (storedHash.startsWith(SCRYPT_V2_PREFIX)) {
    return verifyEncryptedV2Hash(plain, storedHash);
  }

  if (storedHash.startsWith("scrypt$")) {
    return verifyLegacyV1Hash(plain, storedHash);
  }

  return false;
}

/**
 * Returns true if the stored hash uses a legacy format that should be transparently
 * upgraded to `enc-scrypt-v2:` upon successful verification.
 */
export function needsPasswordRehash(storedHash: string): boolean {
  if (typeof storedHash !== "string") return true;
  return !storedHash.startsWith(SCRYPT_V2_PREFIX);
}
