import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_KEY_LEN = 32;

/**
 * Hashes a plain password using Node `scryptSync` with a random 16-byte salt
 * matching `prisma/seed.ts` format (`scrypt$<salt>$<hex>`).
 */
export function hashPassword(plain: string, customSalt?: string): string {
  const password = String(plain ?? "");
  if (!password) {
    throw new Error("Cannot hash an empty password");
  }
  const salt = customSalt ?? randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, SCRYPT_KEY_LEN).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

/**
 * Constant-time scrypt password verification compatible with all seeded users.
 */
export function verifyPassword(plain: string, storedHash: string): boolean {
  if (typeof plain !== "string" || plain.length === 0) return false;
  if (typeof storedHash !== "string" || !storedHash.startsWith("scrypt$")) {
    return false;
  }

  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;

  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length % 2 !== 0) {
    return false;
  }

  try {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (expectedBuf.length === 0) return false;
    const actualBuf = scryptSync(plain, salt, expectedBuf.length);
    if (actualBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}
